import { test, expect, type APIResponse } from "@playwright/test";

// The interface offers every language in modules/i18n/i18n.ts LANGUAGES,
// German first and the default. The language is chosen from a small menu
// with flags (sign-in page) or a list (settings).
const MENU = ["🇩🇪Deutsch", "🇬🇧English", "🇺🇸English (US)", "🇪🇸Español", "🇫🇷Français", "🇮🇳हिन्दी", "🇵🇱Polski", "🇵🇹Português", "🇨🇳简体中文", "🇷🇺Русский", "🇯🇵日本語", "🇹🇼繁體中文"];
const OPTIONS = ["🌐 Automatic (follows the browser)", "🇩🇪 Deutsch", "🇬🇧 English", "🇺🇸 English (US)", "🇪🇸 Español", "🇫🇷 Français", "🇮🇳 हिन्दी", "🇵🇱 Polski", "🇵🇹 Português", "🇨🇳 简体中文", "🇷🇺 Русский", "🇯🇵 日本語", "🇹🇼 繁體中文"];

test.describe("an English browser", () => {
  test.use({ locale: "en-GB", extraHTTPHeaders: { "Accept-Language": "en-GB,en;q=0.9" } });

  test("the language menu on the sign-in page lists every language and switches", async ({ page, context }, info) => {
    const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
    await context.clearCookies();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en", { timeout: 30_000 });
    const trigger = page.getByRole("button", { name: "Language: English" });
    await expect(trigger).toBeVisible({ timeout: 30_000 });
    await expect(trigger).toContainText("EN");
    await trigger.click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitemradio")).toHaveText(MENU);
    await expect(menu.getByRole("menuitemradio", { name: "English", exact: true })).toHaveAttribute("aria-checked", "true");
    await page.waitForTimeout(400); // the menu fades in
    await page.screenshot({ path: `test-results/language-menu/${info.project.name}-login.png` });
    await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/language-menu/${info.project.name}-login-dark.png` });
    await menu.getByRole("menuitemradio", { name: "Français", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr", { timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Langue: Français" })).toBeVisible();
    expect((await context.cookies(origin)).find((c) => c.name === "flowplan-lang")?.value).toBe("fr");

    // Keyboard: open with Enter, move with the arrows, choose with Enter.
    if (info.project.name === "desktop") {
      // After the reload the button is there before it reacts (hydration).
      await expect(async () => {
        await page.getByRole("button", { name: "Langue: Français" }).focus();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("menu")).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 30_000 });
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(page.locator("html")).toHaveAttribute("lang", /^(de|en|en-US|es|hi|pl|pt|zh|ru|ja|zh-Hant)$/, { timeout: 30_000 });
    }
    await context.clearCookies();
  });

  test("the language list in the settings shows every language and the automatic choice", async ({ page }, info) => {
    const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
    await page.request.post("/api/auth/demo", { headers: { origin, "Accept-Language": "en-GB,en;q=0.9" } });
    await page.goto("/#settings/appearance");
    const select = page.getByRole("combobox", { name: "Language" });
    await expect(select).toBeAttached({ timeout: 60_000 });
    await expect(select.locator("option")).toHaveText(OPTIONS);
    await expect(select).toHaveValue("");
    await select.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/language-menu/${info.project.name}-settings.png` });
    if (info.project.name === "desktop") {
      await page.locator(".language-select").click();
      await expect(page.locator(".fp-select-list")).toBeVisible();
      await expect(page.locator(".fp-select-list")).toContainText("🇩🇪 Deutsch");
      await expect(page.locator(".fp-select-list")).toContainText("🇫🇷 Français");
      await page.screenshot({ path: `test-results/language-menu/${info.project.name}-settings-open.png` });
      await page.keyboard.press("Escape");
    }
  });
});

// German is the default: a browser that asks for no language Flowplan offers
// gets German. French is chosen in the settings, and "automatic" goes back
// to German for the Italian browser.
test.describe("German by default", () => {
  test.use({ locale: "it-IT", extraHTTPHeaders: { "Accept-Language": "it-IT,it;q=0.9" } });
  test("a browser without a supported language sees German", async ({ page, context }, info) => {
    await context.clearCookies();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "de", { timeout: 30_000 });
    const trigger = page.getByRole("button", { name: "Sprache: Deutsch – DE" });
    await expect(trigger).toBeVisible({ timeout: 30_000 });
    await page.screenshot({ path: `test-results/language-menu/${info.project.name}-login-de.png` });
    await trigger.click();
    await expect(page.getByRole("menu").getByRole("menuitemradio", { name: "Deutsch", exact: true })).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    // Signed in, the workspace is German too.
    const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
    await page.request.post("/api/auth/demo", { headers: { origin, "Accept-Language": "it-IT,it;q=0.9" } });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "de", { timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Suchen" }).first()).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `test-results/language-menu/${info.project.name}-workspace-de.png` });
  });

  // The demo account is shared: left in another language, the following
  // specs turn into it. A hook resets it, with time of its own after a timeout.
  let reset: (() => Promise<APIResponse>) | undefined;
  test.afterEach(async () => {
    await reset?.();
    reset = undefined;
  });
  test("French in the settings switches the interface; automatic goes back to German", async ({ page }, info) => {
    const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
    await page.request.post("/api/auth/demo", { headers: { origin, "Accept-Language": "it-IT,it;q=0.9" } });
    const boot = await (await page.request.get("/api/bootstrap")).json();
    reset = () => page.request.post("/api/command", { headers: { origin }, data: { workspaceId: boot.workspace.id, action: "profile.language", language: null } });
    await reset();
    await page.goto("/#settings/appearance");
    const select = page.getByRole("combobox", { name: "Sprache" });
    await expect(select).toBeAttached({ timeout: 60_000 });
    await page.locator(".language-select").click();
    await page.locator(".fp-select-list").getByText("🇫🇷 Français", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr", { timeout: 30_000 });
    const french = page.getByRole("combobox", { name: "Langue" });
    await expect(french).toBeAttached({ timeout: 30_000 });
    await expect(french).toHaveValue("fr");
    // The card "Sprache und Design" (#1374).
    await expect(page.getByText("Langue et thème").first()).toBeVisible();
    await page.screenshot({ path: `test-results/language-menu/${info.project.name}-settings-fr.png` });
    // The workspace in French.
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr", { timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Rechercher" }).first()).toBeVisible({ timeout: 30_000 });
    // Back to automatic: the Italian browser gets German.
    // A new document: a hash change right after "/" can lose to the
    // workspace opening its start page.
    await page.goto("about:blank");
    await page.goto("/#settings/appearance");
    await expect(french).toBeAttached({ timeout: 60_000 });
    await page.locator(".language-select").click();
    await page.locator(".fp-select-list").getByText(/^🌐/).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "de", { timeout: 30_000 });
  });
});
