// The "Date" format of formula properties (#1385): a date or timestamp
// result shows like a date property with its standard short date and the
// reader's automatic clock for times – in tables, records, cards, the
// clipboard, placeholders and widgets. Number properties keep their formats;
// exports and the API keep the ISO value.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Field, Identity, Page } from "../lib/types";

process.env.FLOWPLAN_DATA_DIR = mkdtempSync(join(tmpdir(), "flowplan-formula-date-"));
process.env.APP_URL = "https://flowplan.example.test";
const { one, run, id } = await import("../lib/db");
const { createWorkspace, createPage } = await import("../lib/seed");
const { database } = await import("../lib/api");
const { addProperty, updateProperty, propertySettings } = await import("../lib/mcp-properties");
const { LINK_FORMAT } = await import("../lib/cell-links");
const {
  FORMULA_DATE_FORMAT,
  displayText,
  fieldUnit,
  formatAfterTypeChange,
  formatFieldDate,
  formatFormulaDate,
  formulaFormats,
  formulaNumberFormat,
  isFormulaDateFormat,
  numberFormats,
  unitFormat,
} = await import("../lib/field-format");
const { clipboardCell } = await import("../lib/database-clipboard");
const { cellLabel } = await import("../lib/cell-label");
const { placeholderValue } = await import("../lib/record-placeholders");

const formula = (format?: string, extra: Partial<Field> = {}): Field => ({ id: "f", name: "F", type: "formula", format, ...extra });
const nbsp = (s: string) => s.replace(/\u00a0|\u202f/g, " ");

test("the Date format shows date and timestamp results like a date property", () => {
  assert.equal(FORMULA_DATE_FORMAT, "date");
  assert.equal(formulaFormats.date, "Datum");
  assert.equal(formulaFormats[LINK_FORMAT], "Link");
  assert.equal(Object.hasOwn(numberFormats, "date"), false);
  for (const key of Object.keys(numberFormats)) assert.equal(formulaFormats[key], numberFormats[key]);
  assert.equal(isFormulaDateFormat("date"), true);
  for (const key of ["", "eur", LINK_FORMAT, undefined]) assert.equal(isFormulaDateFormat(key), false);
  assert.equal(unitFormat("date"), false);
  assert.equal(fieldUnit({ format: "date", unit: "kg" }), "");
  assert.equal(formulaNumberFormat({ format: "date" }), false);
  assert.equal(formulaNumberFormat({ format: "eur" }), true);
  assert.equal(formulaNumberFormat({ unit: "kg" }), true);

  const field = (format = "date", extra: Partial<Field> = {}) => formula(format, extra);
  assert.equal(displayText(field(), "2026-09-04"), "4. Sept. 2026");
  assert.equal(displayText(field(), "2026-09-04T14:05:00Z", "UTC", 24), "4. Sept. 2026, 14:05 (UTC+00:00)");
  assert.equal(displayText(field(), "2026-09-04T14:05:00Z", "UTC", 12), "4. Sept. 2026, 2:05 PM (UTC+00:00)");
  // Only date results are formatted: numbers, other text and errors stay as computed.
  assert.equal(displayText(field("date", { unit: "kg" }), 1234.5), "1234.5");
  assert.equal(displayText(field(), "soon"), "soon");
  assert.equal(displayText(field(), "#ERROR"), "#ERROR");
  assert.equal(displayText(field("eur"), "2026-09-04"), "2026-09-04");
  assert.equal(nbsp(displayText(field("eur"), 12)), "12,00 €");
  assert.equal(formatFormulaDate(field(), "2026-09-04", "UTC"), "4. Sept. 2026");
  assert.equal(formatFormulaDate(field(), "soon"), null);
  assert.equal(formatFormulaDate(field("eur"), "2026-09-04"), null);
  // Same as a date property with its default format.
  assert.equal(formatFormulaDate(field(), "2026-09-04", "UTC"), formatFieldDate("2026-09-04", { format: "" }, "UTC"));

  // Type changes drop formats that no longer fit; date styles not offered on
  // formula properties become the single Date format.
  assert.equal(formatAfterTypeChange("date", "number"), undefined);
  assert.equal(formatAfterTypeChange("date", "text"), undefined);
  assert.equal(formatAfterTypeChange("date", "date"), undefined);
  assert.equal(formatAfterTypeChange("date", "formula"), "date");
  assert.equal(formatAfterTypeChange("long", "formula"), "date");
  assert.equal(formatAfterTypeChange("eu", "formula"), "date");
  assert.equal(formatAfterTypeChange(LINK_FORMAT, "date"), undefined);
  assert.equal(formatAfterTypeChange(LINK_FORMAT, "formula"), LINK_FORMAT);
  assert.equal(formatAfterTypeChange("eur", "formula"), "eur");
  assert.equal(formatAfterTypeChange("eur", "number"), "eur");
});

test("clipboard, labels and placeholders use the formula's Date format", () => {
  const ctx = { yes: "Ja", no: "Nein", untitled: "Ohne Titel", unavailable: "Nicht verfügbar", zone: "UTC" };
  const field = formula("date");
  assert.equal(clipboardCell(field, "2026-09-04", ctx), "4. Sept. 2026");
  assert.equal(clipboardCell(field, "2026-09-04T14:05:00Z", ctx), "4. Sept. 2026, 14:05 (UTC+00:00)");
  assert.equal(clipboardCell(field, "soon", ctx), "soon");
  assert.equal(clipboardCell(field, 1234.5, ctx), "1234.5");
  assert.equal(cellLabel(field, "2026-09-04", { zone: "UTC" }), "4. Sept. 2026");
  const fmt = { tag: "de-DE", zone: "UTC" };
  assert.equal(placeholderValue(field, "2026-09-04", fmt), "4. Sept. 2026");
  assert.equal(placeholderValue(field, "soon", fmt), "soon");
  assert.equal(nbsp(placeholderValue(formula("eur"), 12, fmt)), "12,00 €");
});

async function person(name: string): Promise<Identity> {
  const uid = id();
  await run("INSERT INTO users(id,subject,name,email) VALUES(?,?,?,?)", uid, uid, name, `${name.toLowerCase()}@example.test`);
  return { id: uid, name, email: `${name.toLowerCase()}@example.test`, disabled: 0, created_at: "", groups: [], isAdmin: false };
}

test("MCP accepts date for formulas only and cleans it on type changes", async () => {
  assert.match(propertySettings.format.description || "", /formula only: link .*, date \(/);
  const owner = await person("Ana");
  const wid = await createWorkspace(owner.id, "Kalender");
  const space = (await one<{ id: string }>("SELECT id FROM spaces WHERE workspace_id=?", wid))!.id;
  const dbId = await createPage(wid, space, owner.id, "Geburtstage", "database");
  const page = async () => (await one<Page>("SELECT * FROM pages WHERE id=?", dbId))!;
  const birthday = await addProperty(owner, await page(), {
    name: "Nächster Geburtstag",
    type: "formula",
    formula: 'dateAdd(today(), 1, "year")',
    format: "date",
  });
  const fields = (await database(dbId)).fields;
  assert.equal(fields.find((f) => f.id === birthday)!.format, "date");
  // Only formulas have the Date format; not even other date styles are formula formats.
  await assert.rejects(addProperty(owner, await page(), { name: "Betrag", type: "number", format: "date" }), { status: 400 });
  await assert.rejects(addProperty(owner, await page(), { name: "Lang", type: "formula", formula: "today()", format: "long" }), { status: 400 });
  // Changing the type drops the format that no longer fits.
  await updateProperty(owner, await page(), birthday, { type: "number" });
  assert.equal((await database(dbId)).fields.find((f) => f.id === birthday)!.format, undefined);
  // A date property's style becomes the formula's single Date format, and back.
  const due = await addProperty(owner, await page(), { name: "Fällig", type: "date", format: "long" });
  await updateProperty(owner, await page(), due, { type: "formula", formula: "today()" });
  assert.equal((await database(dbId)).fields.find((f) => f.id === due)!.format, "date");
  await updateProperty(owner, await page(), due, { type: "date" });
  assert.equal((await database(dbId)).fields.find((f) => f.id === due)!.format, undefined);
});
