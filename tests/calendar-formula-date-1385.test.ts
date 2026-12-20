// A calendar view can use a formula with the Date format (#1385) as its
// date property: events appear on the formula's dates, while the formula
// stays computed – moving, creating and clearing events is disabled.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Field, Identity, Page, Row, View } from "../lib/types";

process.env.FLOWPLAN_DATA_DIR = mkdtempSync(join(tmpdir(), "flowplan-calendar-formula-date-"));
process.env.APP_URL = "https://flowplan.example.test";
const { one, run, id } = await import("../lib/db");
const { createWorkspace, createPage } = await import("../lib/seed");
const { database } = await import("../lib/api");
const { addProperty } = await import("../lib/mcp-properties");
const { setView } = await import("../lib/mcp-structure");
const { computedCells } = await import("../lib/database");
const { scheduleFields, schedulePatch } = await import("../lib/database-timeline");
const { calendarRange, calendarPatch } = await import("../lib/database-calendar");

const title: Field = { id: "title", name: "Name", type: "text" };
const birthday: Field = { id: "birthday", name: "Geburtstag", type: "date", noTime: true };
const nextBirthday: Field = {
  id: "next",
  name: "Nächster Geburtstag",
  type: "formula",
  format: "date",
  formula: 'dateAdd(prop("Geburtstag"), 1, "year")',
};
const fields: Field[] = [title, birthday, nextBirthday];
const view = (extra: Partial<View> = {}): View =>
  ({ id: "cal", name: "Kalender", type: "calendar", dateField: "next", calendar: { mode: "month", timeZone: "UTC" }, filters: [], sorts: [], ...extra }) as View;

test("a calendar uses a formula with the Date format as a read-only date property", () => {
  const cal = view();
  const schedule = scheduleFields(fields, cal);
  assert.equal(schedule.start?.id, "next");
  assert.equal(schedule.invalidEnd, false);
  assert.equal(schedule.writable, false);
  // Without an explicit date field, an actual date property comes first; a
  // formula date is only the fallback.
  assert.equal(scheduleFields(fields, view({ dateField: undefined })).start?.id, "birthday");
  assert.equal(scheduleFields([title, nextBirthday], view({ dateField: undefined })).start?.id, "next");
  // A timeline does not accept the formula's date (it would need to write it).
  const timeline = view({ dateField: "next" }) as View;
  timeline.type = "timeline";
  assert.equal(scheduleFields(fields, timeline).start, undefined);

  const row = { id: "r", page_id: "p", position: 0, created_at: "", updated_at: "", created_by: "", updated_by: "", version: 1, cells: { birthday: "2026-01-06" } } as Row;
  const cells = computedCells(row, fields);
  assert.equal(cells.next, "2027-01-06");
  const range = calendarRange({ cells }, fields, cal, "UTC");
  assert.deepEqual(range, { timed: false, start: "2027-01-06", end: "2027-01-06", startMs: 0, endMs: 0, implicitEnd: true });
  // A formula end date works for display too, still read-only.
  const withEnd = scheduleFields(fields, view({ dateField: "birthday", endDateField: "next" }));
  assert.equal(withEnd.end?.id, "next");
  assert.equal(withEnd.writable, false);
  // Changing calendar events would write the formula: refused.
  assert.throws(() => calendarPatch({ cells }, fields, cal, { operation: "move-calendar", days: 1, timeZone: "UTC" }), /berechnet/);
  assert.throws(() => calendarPatch({ cells }, fields, cal, { operation: "set-range", start: "2027-01-07", end: "", timeZone: "UTC" }), /berechnet/);
  assert.throws(() => schedulePatch({ cells }, fields, cal, { operation: "move", days: 1 }), /berechnet/);
  assert.throws(() => schedulePatch({ cells }, fields, cal, { operation: "clear" }), /berechnet/);
});

async function person(name: string): Promise<Identity> {
  const uid = id();
  await run("INSERT INTO users(id,subject,name,email) VALUES(?,?,?,?)", uid, uid, name, `${name.toLowerCase()}@example.test`);
  return { id: uid, name, email: `${name.toLowerCase()}@example.test`, disabled: 0, created_at: "", groups: [], isAdmin: false };
}

test("MCP set_view accepts a Date formula as a calendar date property, not for timelines", async () => {
  const owner = await person("Ana");
  const wid = await createWorkspace(owner.id, "Kalender");
  const space = (await one<{ id: string }>("SELECT id FROM spaces WHERE workspace_id=?", wid))!.id;
  const dbId = await createPage(wid, space, owner.id, "Geburtstage", "database");
  const page = async () => (await one<Page>("SELECT * FROM pages WHERE id=?", dbId))!;
  // createPage makes a default task database; add the Date formula.
  const next = await addProperty(owner, await page(), {
    name: "Nächster Geburtstag",
    type: "formula",
    formula: 'dateAdd(today(), 1, "year")',
    format: "date",
  });
  const created = await setView(owner, {
    databaseId: dbId,
    name: "Geburtstage",
    type: "calendar",
    dateProperty: "Nächster Geburtstag",
  });
  assert.equal(created.views.find((v) => v.name === "Geburtstage")?.dateProperty, "Nächster Geburtstag");
  const stored = (await database(dbId)).views.find((v) => v.name === "Geburtstage")!;
  assert.equal(stored.dateField, next);
  // A timeline cannot schedule through the computed formula date.
  await assert.rejects(
    setView(owner, { databaseId: dbId, name: "Plan", type: "timeline", dateProperty: "Nächster Geburtstag" }),
    /Datumseigenschaft/,
  );
});
