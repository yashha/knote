import { test, expect } from "@playwright/test";
import { z } from "zod";
import { createdResult } from "../helpers/created-result";

const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

test("an empty page shows the start chips at its bottom and hides them with the first character", async ({ page }, info) => {
  test.skip(!process.env.FLOWPLAN_DATA_DIR, "Braucht den Datenordner des Testservers.");
  await page.request.post("/api/auth/demo", { headers: { origin } });
  await page.request.post("/api/command", { headers: { origin }, data: { action: "profile.onboarded" } });
  const boot = z.object({ workspace: z.object({ id: z.string() }), spaces: z.array(z.object({ id: z.string() })).min(1) }).parse(await (await page.request.get("/api/bootstrap")).json());
  const id = createdResult(
    await (
      await page.request.post("/api/command", {
        headers: { origin },
        data: { action: "page.create", workspaceId: boot.workspace.id, spaceId: boot.spaces[0].id, kind: "document", title: `Zz${Math.random().toString(36).slice(2)}${Date.now()}` },
      })
    ).json(),
  ).id;
  try {
    await page.goto(`/#page=${id}`);
    const editor = page.getByLabel("Dokumentinhalt", { exact: true });
    await expect(editor).toBeVisible({ timeout: 30_000 });
    const start = page.locator(".page-content .empty-start");
    await expect(start).toBeVisible();
    await expect(page.locator(".page-content .subpages")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Unterseite hinzufügen", exact: true })).toHaveCount(0);
    // The input area reaches down to the start chips; the chips are pushed
    // to the bottom of the page while the content is short.
    expect(
      await page.evaluate(() => {
        const article = document.querySelector(".page-content")!;
        const editor = article.querySelector(".document-editor")!;
        const chips = article.querySelector(".empty-start")!;
        return Math.round(chips.getBoundingClientRect().top - editor.getBoundingClientRect().bottom);
      }),
    ).toBe(0);
    if (info.project.name !== "mobile") {
      expect(
        await page.evaluate(() => {
          const article = document.querySelector(".page-content")!;
          const scroller = article.closest(".main-scroll")!;
          const chips = article.querySelector(".empty-start")!;
          const bottomPadding = parseFloat(getComputedStyle(article).paddingBottom);
          return Math.round(scroller.getBoundingClientRect().bottom - chips.getBoundingClientRect().bottom - bottomPadding);
        }),
      ).toBe(0);
    }
    await editor.click();
    await page.keyboard.type("x");
    await expect(start).toHaveCount(0);
  } finally {
    await page.request.post("/api/command", { headers: { origin }, data: { action: "page.delete", pageId: id } });
  }
});
