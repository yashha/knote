import { test, expect, type Page } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { join } from "node:path";
import { createdResult } from "../helpers/created-result";

// Back and forward (#125, modules/settings-kit/history-nav.ts): with the
// keyboard shortcuts and the browser's own history, per tab; dialogs add no
// step, a record does.
const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

async function setup(page: Page) {
  const db = new DatabaseSync(join(process.env.FLOWPLAN_DATA_DIR!, "flowplan.sqlite"));
  db.exec("PRAGMA busy_timeout=5000;");
  const uid = randomUUID(),
    token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO users(id,subject,name,email,onboarded_at) VALUES(?,?,?,?,?)").run(uid, `history-nav:${uid}`, "Hanna Verlauf", `${uid}@example.test`, Date.now());
  db.prepare("INSERT INTO sessions(token,user_id,groups_json,expires) VALUES(?,?,?,?)").run(createHash("sha256").update(token).digest("hex"), uid, "[]", Date.now() + 3_600_000);
  db.close();
  await page.context().addCookies([{ name: "flowplan_session", value: token, url: origin, httpOnly: true, sameSite: "Lax" }]);
  const command = async <Input extends { action: string }>(data: Input) => {
    const response = await page.request.post("/api/command", { headers: { origin }, data });
    expect(response.ok(), await response.text()).toBe(true);
    return response.json();
  };
  await command({ action: "workspace.create", name: "Verlauf" });
  const boot = await (await page.request.get("/api/bootstrap")).json();
  const create = async (title: string, kind = "document") =>
    createdResult(await command({ action: "page.create", workspaceId: boot.workspace.id, spaceId: boot.spaces[0].id, title, kind })).id;
  const a = await create("Seite A"),
    b = await create("Seite B"),
    c = await create("Seite C"),
    table = await create("Liste", "database");
  const row = createdResult(await command({ action: "row.create", pageId: table, cells: { title: "Eintrag Eins" } })).id;
  return { a, b, c, table, row };
}

const title = (page: Page) => page.locator(".page-title");
// Nothing focused: the shortcuts outside of text.
const blur = (page: Page) => page.evaluate(() => {
  const active: (Element & { blur?(): void }) | null = document.activeElement;
  if (active === null) return;
  if (active.blur === undefined) throw new TypeError("Active element cannot blur");
  return active.blur();
});
const open = async (page: Page, hash: string, expected: string) => {
  await page.evaluate((h) => (location.hash = h), hash);
  await expect(title(page)).toHaveValue(expected);
};

test("back and forward: shortcuts, the browser's back, dialogs and records", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard and mouse on the desktop.");
  test.skip(!process.env.FLOWPLAN_DATA_DIR, "Needs the test server data directory.");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { a, b, c, table, row } = await setup(page);

  await page.goto(`/#page=${a}`);
  await expect(title(page)).toHaveValue("Seite A");

  // A → B (from the page tree) → C.
  await page.locator(`.page-nav[data-page-id="${b}"]`).first().click();
  await expect(title(page)).toHaveValue("Seite B");
  await open(page, `page=${c}`, "Seite C");

  // Both Alt+arrows and the platform's primary modifier with brackets.
  await blur(page);
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(title(page)).toHaveValue("Seite B");
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(title(page)).toHaveValue("Seite A");
  await page.keyboard.press("ControlOrMeta+BracketRight");
  await expect(title(page)).toHaveValue("Seite B");
  await page.keyboard.press("ControlOrMeta+BracketLeft");
  await expect(title(page)).toHaveValue("Seite A");
  await page.keyboard.press("Alt+ArrowRight");
  await expect(title(page)).toHaveValue("Seite B");
  // While typing, Alt+← moves through the text and stays on the page.
  await title(page).click();
  await page.keyboard.press("End");
  await page.keyboard.press("Alt+ArrowLeft");
  await page.waitForTimeout(400);
  await expect(title(page)).toHaveValue("Seite B");
  await expect(page).toHaveURL(new RegExp(`#page=${b}$`));
  await blur(page);

  // The browser's own back and forward take the same steps.
  await page.goBack();
  await expect(title(page)).toHaveValue("Seite A");
  await page.goForward();
  await expect(title(page)).toHaveValue("Seite B");

  // A dialog (the search) adds no step.
  const length = await page.evaluate(() => history.length);
  await blur(page);
  await page.keyboard.press("ControlOrMeta+K");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => history.length)).toBe(length);

  // A record has its address: a step. Closing it goes back to its database
  // (no further step), so back from the database is the page before it again.
  await page.evaluate((h) => (location.hash = h), `page=${table}`);
  await expect(page.locator(".page-title")).toHaveValue("Liste");
  await page.evaluate((h) => (location.hash = h), `page=${table}&row=${row}`);
  const record = page.locator(".modal.record-dialog");
  await expect(record.locator(".row-title-input")).toHaveValue("Eintrag Eins");
  // (The record's title is kept for the lists while it is open.)
  await page.waitForTimeout(600);
  await page.keyboard.press("Escape");
  await expect(record).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`#page=${table}$`));
  await blur(page);
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(title(page)).toHaveValue("Seite B");
  expect(errors).toEqual([]);
});
