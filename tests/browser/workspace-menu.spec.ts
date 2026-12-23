import { test, expect, type Page } from "@playwright/test";

// The workspace menu in the sidebar footer (#565): the open workspace, the
// workspaces, legal entries if set up, and signing out last, apart. Theme,
// about and what's new live in Settings and the Help menu. The adjacent
// More button opens tools.
const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
// Screenshots on request: WORKSPACE_MENU_SCREENSHOTS=<path prefix>.
const shots = process.env.WORKSPACE_MENU_SCREENSHOTS || "";

const sidebar = (page: Page) => page.locator("aside.sidebar");
async function signIn(page: Page) {
  await page.request.post("/api/auth/demo", { headers: { origin } });
  await page.request.post("/api/command", { headers: { origin }, data: { action: "profile.onboarded" } });
  await page.addInitScript(() => {
    try {
      localStorage.setItem("flowplan-app-promo", "1");
    } catch {}
  });
}
async function showSidebar(page: Page, phone: boolean) {
  if (!phone) return;
  // useMedia renders the phone footer only after hydration. The topbar
  // button can already be visible before it handles the first tap.
  await expect(sidebar(page).locator(".sidebar-more")).toBeAttached();
  await page.locator(".topbar").getByRole("button", { name: "Navigation öffnen", exact: true }).click();
  await expect(page.locator(".nav-open .sidebar")).toBeInViewport({ ratio: 0.9 });
}
async function openMenu(page: Page) {
  await sidebar(page).locator(".workspace-switch").click();
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem").first()).toBeVisible();
  return menu;
}

test("the workspace menu shows the open workspace and the workspaces, signing out last", async ({ page }, info) => {
  const phone = info.project.name === "mobile";
  await signIn(page);
  const command = async <Input extends { action: string }>(data: Input) => {
    const response = await page.request.post("/api/command", { headers: { origin }, data });
    expect(response.ok(), await response.text()).toBe(true);
    return response.json();
  };
  const boot = await (await page.request.get("/api/bootstrap")).json();
  const name = `Menü ${info.project.name} ${Date.now()}`;
  await command({ action: "workspace.create", name });
  await page.goto("/#home");
  await showSidebar(page, phone);

  const footer = sidebar(page).locator(".sidebar-account");
  await expect(footer.locator(".workspace-switch")).toBeInViewport();
  await expect(footer.locator(".workspace-switch small")).toHaveCount(0);
  await expect(sidebar(page).getByRole("button", { name: "Kontomenü" })).toHaveCount(0);

  const menu = await openMenu(page);
  // The menu starts at the left window edge and is wider than the sidebar.
  await expect.poll(async () => Math.round((await menu.boundingBox())!.x)).toBe(0);
  if (!phone) await expect.poll(async () => Math.round((await menu.boundingBox())!.width)).toBeGreaterThanOrEqual(320);
  // The open workspace on top: its icon, name and member count, not an
  // entry of its own.
  const workspaceHead = menu.locator(".workspace-menu-workspace");
  await expect(workspaceHead).toContainText(boot.workspace.name);
  await expect(workspaceHead).toContainText(`${boot.members.length} ${boot.members.length === 1 ? "Mitglied" : "Mitglieder"}`);
  await expect(workspaceHead.locator(".workspace-letter")).toBeVisible();
  expect((await workspaceHead.locator(".workspace-letter").boundingBox())!.width).toBeGreaterThanOrEqual(40);
  if (boot.user.email) await expect(workspaceHead).not.toContainText(boot.user.email);
  await expect(workspaceHead).not.toHaveAttribute("role", "menuitem");
  // The workspaces, then creating one.
  const texts = (await menu.getByRole("menuitem").allTextContents()).map((s) => s.trim());
  // (A workspace's entry starts with its letter tile.)
  const workspace = (n: string) => texts.findIndex((s) => s.endsWith(n));
  expect(workspace(boot.workspace.name)).toBeGreaterThanOrEqual(0);
  expect(workspace(name)).toBeGreaterThanOrEqual(0);
  const create = texts.indexOf("Arbeitsbereich erstellen");
  expect(create).toBeGreaterThan(workspace(name));
  // Theme, about and what's new moved to Settings and the Help menu;
  // signing out is last, apart, in the danger colour (#1374).
  for (const gone of ["Dunkles Design", "Helles Design", "Über K-Note", "Was ist neu"]) {
    await expect(menu.getByRole("menuitem", { name: gone, exact: true })).toHaveCount(0);
  }
  await expect(menu.getByRole("group", { name: "Konto" })).toHaveCount(0);
  expect(texts.at(-1)).toBe("Abmelden");
  await expect(menu.getByRole("menuitem", { name: "Abmelden" })).toHaveClass(/workspace-menu-sign-out/);

  // A proper menu: arrow keys, End and typeahead move the focus.
  await page.keyboard.press("End");
  await expect(menu.getByRole("menuitem", { name: "Abmelden" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(menu.getByRole("menuitem").nth(texts.length - 2)).toBeFocused();
  await page.keyboard.press("Home");
  // (Radix moves the focus a moment later; typing waits for it.)
  await expect(menu.getByRole("menuitem").first()).toBeFocused();
  await page.keyboard.type("Einst");
  await expect(menu.getByRole("menuitem", { name: "Einstellungen" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);

  // Switching workspaces from this menu keeps the drawer open on phones.
  await showSidebar(page, phone && !(await page.locator(".app-shell.nav-open").count()));
  await (await openMenu(page)).getByRole("menuitem").filter({ hasText: name }).click();
  await expect(sidebar(page).locator(".workspace-switch")).toContainText(name);
  // A switch from this menu keeps the drawer open.
  await expect(sidebar(page).locator(".workspace-switch")).toBeInViewport();
  const back = await openMenu(page);
  await expect(back.locator(".workspace-menu-workspace")).toContainText(name);
  await back.getByRole("menuitem").filter({ hasText: boot.workspace.name }).first().click();
  await expect(sidebar(page).locator(".workspace-switch")).toContainText(boot.workspace.name);
});

test("signing out from the workspace menu", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "One run covers the shared code path.");
  // A context of its own: signing out ends the shared demo session only here.
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await signIn(page);
    await page.goto(`${origin}/#home`);
    await (await openMenu(page)).getByRole("menuitem", { name: "Abmelden" }).click();
    await page.waitForURL((url) => url.hash === "");
    expect((await page.request.get(`${origin}/api/bootstrap`)).ok()).toBe(false);
  } finally {
    await context.close();
  }
});

// "App installieren" at the bottom of the sidebar (#1374): in the browser,
// closed for a visit with ×, gone after three closes or once switched off
// in Settings → Offline & Geräte; it leads to the apps there. (Switched off
// for the other specs, tests/browser/global-setup.ts; switched off again at
// the end.)
test("the install hint in the sidebar", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the sidebar's bottom, one run");
  await signIn(page);
  const hint = (step: string) => page.request.post("/api/command", { headers: { origin }, data: { action: "profile.installHint", installHint: step } });
  try {
    expect((await hint("show")).ok()).toBe(true);
    await page.goto("/#home");
    const card = sidebar(page).getByRole("complementary", { name: "App installieren" });
    await expect(card).toBeVisible();
    await card.getByRole("link", { name: /App installieren/ }).click();
    await expect(page).toHaveURL(/#settings\/devices\/apps$/);
    // The apps: computers first, then Android, then iPhone and iPad.
    const apps = page.locator("section#apps .setting-label");
    await expect(apps.nth(0)).toHaveText("Windows, macOS und Linux");
    await expect(apps.nth(1)).toHaveText("Android");
    await expect(apps.nth(2)).toHaveText("iPhone und iPad");
    // Three closes, each until the next visit; then it stays away.
    for (let i = 1; i <= 3; i++) {
      await page.goto("/#home");
      await page.reload();
      await expect(card).toBeVisible();
      await card.getByRole("button", { name: "Hinweis schließen" }).click();
      await expect(card).toHaveCount(0);
    }
    await page.reload();
    await expect(sidebar(page).locator(".page-nav").first()).toBeVisible();
    await expect(card).toHaveCount(0);
    // The settings' switch brings it back. A load of its own: an address
    // that only changes behind the # while the page still starts up is lost.
    await page.goto("about:blank");
    await page.goto("/#settings/devices/install-hint");
    const toggle = page.getByRole("switch", { name: "Hinweis „App installieren“ in der Seitenleiste" });
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await page.goto("/#home");
    await page.reload();
    await expect(card).toBeVisible();
  } finally {
    await hint("never");
  }
});

// The open menu (desktop, light and dark) and the sidebar's bottom.
for (const scheme of ["light", "dark"] as const)
  test(`screenshots of the workspace menu, ${scheme}`, async ({ page }, info) => {
    test.skip(!shots || info.project.name !== "desktop", "screenshots on request, desktop layout");
    await page.emulateMedia({ colorScheme: scheme });
    await signIn(page);
    await page.goto("/#home");
    await expect(sidebar(page).locator(".sidebar-account")).toBeVisible();
    await page.waitForTimeout(600);
    // (The development server's indicator covers the sidebar's bottom.)
    await page.evaluate(() => document.querySelector("nextjs-portal")?.remove());
    await sidebar(page).locator(".sidebar-account").screenshot({ path: `${shots}-bottom-${scheme}.png` });
    await sidebar(page).locator(".workspace-switch").click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.waitForTimeout(400);
    await page.getByRole("menu").screenshot({ path: `${shots}-menu-${scheme}.png` });
  });
