import { test, expect, type CDPSession, type Page } from "@playwright/test";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { createdResult } from "../helpers/created-result";
import { nextFrame } from "./frame-signals";

// #647: with "Wischen vom linken Rand" on "Zurück" (in the app), a swipe
// from the right edge goes forward – only then, only with a step forward,
// with a chevron that comes in with the finger, and not over a table that
// still scrolls to the right.

const IPHONE_APP_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 FlowplanMobile/1.4.0";
const shots = process.env.FORWARD_SHOTS;

// Chromium's own back and forward swipes (overscroll history navigation)
// would answer sideways swipes the page leaves alone.
test.use({
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args: ["--overscroll-history-navigation=0", "--disable-features=OverscrollHistoryNavigation"],
  },
  userAgent: IPHONE_APP_UA,
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});

type BridgeCalls = { edge: string[]; forward: boolean[]; haptics: string[] };

const origin = () => process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

async function setUp(page: Page, edge: "back" | "drawer") {
  await page.request.post("/api/auth/demo", { headers: { origin: origin() } });
  await page.request.post("/api/command", { headers: { origin: origin() }, data: { action: "profile.onboarded" } });
  await page.addInitScript((edge) => {
    try {
      localStorage.setItem("flowplan-app-promo", "1");
      if (edge === "back") localStorage.setItem("flowplan.edge-swipe", "back");
    } catch {}
    // What the page told the app (src/bridge-script.ts in flowplan-app).
    const told: BridgeCalls = { edge: [], forward: [], haptics: [] };
    Object.assign(window, { __told: told });
    Object.assign(window, { ReactNativeWebView: { postMessage: () => {} } });
    const bridge = {
      platform: "ios",
      version: "1.1.11",
      refresh: () => {},
      haptic: (kind: string) => told.haptics.push(kind),
      backState: () => {},
      openSettings: () => {},
      edgeSwipe: (mode: string) => told.edge.push(mode),
      forwardState: (on: boolean) => told.forward.push(on),
    };
    Object.assign(window, { FlowplanApp: bridge });
    const hideDevBadge = () => {
      const style = document.createElement("style");
      style.textContent = "nextjs-portal { display: none !important; }";
      document.head.append(style);
    };
    if (document.head) hideDevBadge();
    else document.addEventListener("DOMContentLoaded", hideDevBadge);
  }, edge);
  const boot = await (await page.request.get("/api/bootstrap")).json();
  const command = async <Input extends { action: string }>(data: Input) => {
    const response = await page.request.post("/api/command", { headers: { origin: origin() }, data });
    expect(response.ok(), await response.text()).toBe(true);
    return response.json();
  };
  const create = async (title: string, kind = "document") =>
    createdResult(await command({ action: "page.create", workspaceId: boot.workspace.id, spaceId: boot.spaces[0].id, title, kind })).id;
  return { command, create };
}

// The workspace is listening: it told the app which way the left edge goes.
async function ready(page: Page, mode: string) {
  await expect.poll(() => page.evaluate(() => {
    const w: Window & { __told?: BridgeCalls } = window;
    if (w.__told === undefined) throw new Error("Missing __told");
    return w.__told.edge.at(-1);
  })).toBe(mode);
}
const told = (page: Page) => page.evaluate(() => {
  const w: Window & { __told?: BridgeCalls } = window;
  if (w.__told === undefined) throw new Error("Missing __told");
  return w.__told;
});

// A one-finger swipe from (x0, y) to (x1, y); `during` runs before the
// finger lifts.
async function swipe(page: Page, x0: number, x1: number, y = 420, during?: () => Promise<void>) {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const steps = 10;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / steps, y }] });
    await nextFrame(page);
  }
  await page.waitForTimeout(120);
  if (during) await during();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x1, y }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
  await page.waitForTimeout(300);
}

const title = (page: Page) => page.locator(".page-title");
const open = async (page: Page, hash: string, expected: string) => {
  await page.evaluate((h) => (location.hash = h), hash);
  await expect(title(page)).toHaveValue(expected);
};

test("with “Zurück”, a swipe from the right edge goes forward – only with a step forward, with a chevron", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Touch emulation runs in the mobile project.");
  test.skip(!process.env.FLOWPLAN_DATA_DIR, "Needs the test server.");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { create } = await setUp(page, "back");
  const a = await create("Vorwärts A"),
    b = await create("Vorwärts B");
  await page.goto(`/#page=${a}`);
  await expect(title(page)).toHaveValue("Vorwärts A");
  await ready(page, "back");
  await open(page, `page=${b}`, "Vorwärts B");

  // Nothing ahead: the swipe does nothing (no chevron either).
  const length = await page.evaluate(() => history.length);
  await swipe(page, 388, 150, 420, async () => {
    await expect(page.locator(".forward-swipe-chevron")).toHaveCount(0);
  });
  await expect(title(page)).toHaveValue("Vorwärts B");
  expect(await page.evaluate(() => history.length)).toBe(length);
  // The app hears the edge is not forward's.
  expect((await told(page)).forward.at(-1)).toBe(false);

  // Back (as the app's back swipe does): B lies ahead now.
  await page.goBack();
  await expect(title(page)).toHaveValue("Vorwärts A");
  await expect.poll(async () => (await told(page)).forward.at(-1)).toBe(true);

  // A short swipe springs back: nothing happens.
  await swipe(page, 388, 360);
  await expect(title(page)).toHaveValue("Vorwärts A");

  // From the right edge across: the chevron follows, passes the threshold
  // (one haptic tap) and letting go goes forward.
  await swipe(page, 388, 200, 420, async () => {
    const chevron = page.locator(".forward-swipe-chevron");
    await expect(chevron).toHaveCount(1);
    await expect(chevron).toHaveAttribute("data-armed", "");
    const box = (await chevron.boundingBox())!;
    expect(box.x + box.width).toBeLessThan(390);
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: join(shots, "forward-swipe-chevron.png") });
    }
  });
  await expect(title(page)).toHaveValue("Vorwärts B");
  await expect(page.locator(".forward-swipe-chevron")).toHaveCount(0);
  expect((await told(page)).haptics).toEqual(["light"]);
  // Forward went through the history: back is A again, nothing ahead.
  await expect.poll(async () => (await told(page)).forward.at(-1)).toBe(false);
  expect(errors).toEqual([]);
});

test("with “Seitenleiste öffnen” (the default) the right edge does not go forward", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Touch emulation runs in the mobile project.");
  test.skip(!process.env.FLOWPLAN_DATA_DIR, "Needs the test server.");
  const { create } = await setUp(page, "drawer");
  const a = await create("Rand A"),
    b = await create("Rand B");
  await page.goto(`/#page=${a}`);
  await expect(title(page)).toHaveValue("Rand A");
  await ready(page, "drawer");
  await open(page, `page=${b}`, "Rand B");
  await page.goBack();
  await expect(title(page)).toHaveValue("Rand A");
  await swipe(page, 388, 150);
  await expect(title(page)).toHaveValue("Rand A");
  await expect(page.locator(".forward-swipe-chevron")).toHaveCount(0);
  expect((await told(page)).forward.every((on) => on === false)).toBe(true);
});

test("over a table that still scrolls to the right the swipe scrolls the table, not forward", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Touch emulation runs in the mobile project.");
  test.skip(!process.env.FLOWPLAN_DATA_DIR, "Needs the test server.");
  const { command, create } = await setUp(page, "back");
  const table = await create("Breite Liste", "database");
  const { database } = await (await page.request.get(`/api/pages/${table}`)).json();
  await command({
    action: "database.update",
    pageId: table,
    version: database.version,
    fields: [
      { id: "title", name: "Name", type: "text" },
      ...["a", "b", "c", "d", "e"].map((id) => ({ id, name: `Spalte ${id.toUpperCase()}`, type: "text" })),
    ],
    views: [{ id: "table", name: "Tabelle", type: "table", filters: [], sorts: [] }],
  });
  for (let i = 1; i <= 6; i++) await command({ action: "row.create", pageId: table, cells: { title: `Zeile ${i}`, a: `A${i}`, b: `B${i}`, c: `C${i}` } });
  const next = await create("Danach");
  await page.goto(`/#page=${table}`);
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await ready(page, "back");
  await open(page, `page=${next}`, "Danach");
  await page.goBack();
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await expect.poll(async () => (await told(page)).forward.at(-1)).toBe(true);
  const scroller = page.locator(".data-table-scroll");
  expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth + 1 && el.scrollLeft === 0)).toBe(true);
  // The finger starts on the table, within the right edge … – measured
  // once the page has settled after "back": until then the point can lie
  // beside the table (elementFromPoint gave <html>, flaky with and
  // without #868–#870).
  const spot = async () => {
    const row = (await page.locator("tbody tr").nth(1).boundingBox())!;
    const tableEnd = (await scroller.boundingBox())!;
    const x = Math.round(tableEnd.x + tableEnd.width - 3),
      y = row.y + row.height / 2;
    const onTable = await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest(".data-table-scroll"), { x, y });
    return { x, y, onTable };
  };
  await expect.poll(async () => (await spot()).onTable).toBe(true);
  const { x: onTable, y } = await spot();
  expect(onTable).toBeGreaterThanOrEqual(390 - 24);
  await swipe(page, onTable, 150, y);
  await expect(page).toHaveURL(new RegExp(`#page=${table}`));
  await expect(page.locator(".forward-swipe-chevron")).toHaveCount(0);
  // … or in the margin beside it at the very edge: the table's still.
  await swipe(page, 388, 150, y);
  await expect(page).toHaveURL(new RegExp(`#page=${table}`));
  await expect(page.locator(".forward-swipe-chevron")).toHaveCount(0);
  // Outside the table the same swipe goes forward.
  const head = (await page.locator(".page-title").boundingBox())!;
  await swipe(page, 388, 150, head.y + head.height / 2);
  await expect(title(page)).toHaveValue("Danach");
});


