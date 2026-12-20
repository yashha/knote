import { test, expect } from "@playwright/test";

// The "Date" format of formula properties (#1385): the property dialog offers
// a single "Datum" format that shows date results like a date property, and
// the table cell stays read-only.
test("a formula property can be saved with the Date format", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
  await page.request.post("/api/auth/demo", { headers: { origin } });
  await page.request.post("/api/command", { headers: { origin }, data: { action: "profile.onboarded" } });
  const boot = await (await page.request.get("/api/bootstrap")).json();
  const command = async (data: Record<string, unknown>) => {
    const response = await page.request.post("/api/command", { headers: { origin }, data });
    expect(response.ok(), await response.text()).toBe(true);
    return response.json();
  };
  const p = await command({
    action: "page.create",
    workspaceId: boot.workspace.id,
    spaceId: boot.spaces[0].id,
    title: `Formel-Datum ${testInfo.project.name} ${Date.now()}`,
    kind: "database",
  });
  try {
    const read = async () => (await page.request.get(`/api/pages/${p.id}`)).json();
    const initial = await read();
    await command({
      action: "database.update",
      pageId: p.id,
      version: initial.database.version,
      fields: [
        { id: "title", name: "Name", type: "text" },
        { id: "geburtstag", name: "Geburtstag", type: "date", noTime: true },
        { id: "betrag", name: "Betrag", type: "number" },
        { id: "naechster", name: "Nächster Geburtstag", type: "formula", formula: 'dateAdd(prop("Geburtstag"), 1, "year")' },
      ],
      views: [{ id: "table", name: "Tabelle", type: "table", filters: [], sorts: [] }],
    });
    const ana = await command({ action: "row.create", pageId: p.id, cells: { title: "Ana", geburtstag: "2026-09-04" } });
    await page.goto(`/#page=${p.id}`);
    const table = page.locator(".data-table");
    const row = table.locator(`tr[data-row-id="${ana.id}"]`);
    await expect(row).toBeVisible();
    // Without a format the ISO result is plain text.
    await expect(row).toContainText("2027-09-04");

    await page.locator('th[data-field-id="naechster"] > button').first().click();
    const dialog = page.getByRole("dialog", { name: "Eigenschaft bearbeiten", exact: true });
    await expect(dialog.getByLabel("Formelergebnis")).toHaveText("2027-09-04");
    await expect(dialog.getByText("Das Format „Datum“ zeigt das Ergebnis als Datum an.")).toBeVisible();
    const format = dialog.getByLabel("Format", { exact: true });
    // One Date option, not a list of date styles or a time format selector.
    await expect(format.locator('option[value="date"]')).toHaveCount(1);
    for (const value of ["long", "eu", "iso", "us"]) await expect(format.locator(`option[value="${value}"]`)).toHaveCount(0);
    await format.selectOption("date");
    await expect(dialog.getByLabel("Einheit")).toBeHidden();
    await expect(dialog.getByLabel("Zeitformat")).toHaveCount(0);
    await expect(dialog.getByText("Das Format „Datum“ zeigt das Ergebnis als Datum an.")).toBeHidden();
    await expect(dialog.getByLabel("Formelergebnis")).toHaveText("4. Sept. 2027");
    await dialog.getByRole("button", { name: "Speichern", exact: true }).click();
    await expect
      .poll(async () => (await read()).database.fields.find((f: { id: string }) => f.id === "naechster").format)
      .toBe("date");

    // The table shows the result like a date property, with its calendar icon,
    // and stays a read-only computed cell (no date picker or input).
    const formulaCell = row.locator("td").filter({ has: page.locator(".date-cell-text", { hasText: "4. Sept. 2027" }) });
    await expect(formulaCell).toHaveCount(1);
    await expect(formulaCell.locator("input, [contenteditable='true']")).toHaveCount(0);
    await page.screenshot({ path: `test-results/formula-date-verification/${testInfo.project.name}-table.png` });

    // A number property offers no Date format.
    await page.locator('th[data-field-id="betrag"] > button').first().click();
    const numberDialog = page.getByRole("dialog", { name: "Eigenschaft bearbeiten", exact: true });
    await expect(numberDialog.getByLabel("Zahlenformat").locator('option[value="date"]')).toHaveCount(0);
    await numberDialog.getByRole("button", { name: "Schließen", exact: true }).click();
    expect(errors).toEqual([]);
  } finally {
    await command({ action: "page.delete", pageId: p.id });
  }
});

test("a calendar view can use a Date formula as its read-only date field", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
  await page.request.post("/api/auth/demo", { headers: { origin } });
  await page.request.post("/api/command", { headers: { origin }, data: { action: "profile.onboarded" } });
  const boot = await (await page.request.get("/api/bootstrap")).json();
  const command = async (data: Record<string, unknown>) => {
    const response = await page.request.post("/api/command", { headers: { origin }, data });
    expect(response.ok(), await response.text()).toBe(true);
    return response.json();
  };
  const p = await command({
    action: "page.create",
    workspaceId: boot.workspace.id,
    spaceId: boot.spaces[0].id,
    title: `Kalender-Formel-Datum ${testInfo.project.name} ${Date.now()}`,
    kind: "database",
  });
  try {
    const read = async () => (await page.request.get(`/api/pages/${p.id}`)).json();
    const initial = await read();
    await command({
      action: "database.update",
      pageId: p.id,
      version: initial.database.version,
      fields: [
        { id: "title", name: "Name", type: "text" },
        { id: "today", name: "Heute", type: "formula", formula: "today()", format: "date" },
      ],
      views: [
        {
          id: "cal",
          name: "Kalender",
          type: "calendar",
          dateField: "today",
          default: true,
          calendar: { mode: "month", timeZone: "UTC" },
          filters: [],
          sorts: [],
        },
      ],
    });
    const day = new Date().toISOString().slice(0, 10);
    await command({ action: "row.create", pageId: p.id, cells: { title: "Ana" } });
    await page.goto(`/#page=${p.id}`);
    const calendar = page.locator(".calendar-view");
    await expect(calendar).toBeVisible();
    await expect(calendar.locator(`.calendar-day[data-day="${day}"]`)).toContainText("Ana");
    // Computed dates cannot be dragged or edited.
    await expect(calendar.locator(".calendar-drag, .calendar-edit")).toHaveCount(0);

    await page.getByTitle("Ansicht und Eigenschaften", { exact: true }).first().click();
    const settings = page.getByRole("dialog", { name: "Ansicht konfigurieren", exact: true });
    await settings.getByRole("tab", { name: "Datum", exact: true }).click();
    const dateField = settings.getByLabel("Datumsfeld", { exact: true });
    await expect(dateField.locator('option[value="today"]')).toHaveText("Heute");
    await expect(dateField).toHaveValue("today");
    await settings.getByRole("button", { name: "Schließen", exact: true }).click();
    expect(errors).toEqual([]);
  } finally {
    await command({ action: "page.delete", pageId: p.id });
  }
});
