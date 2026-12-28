import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createAxeBuilder } from "./axe";
import { palettes } from "../../src/lib/themes";

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("the highlighted document matches the canonical file", async ({
    page,
    request,
  }, info) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Agent Mode" }).click();
    await expect(page).toHaveURL("/agent/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^# /);
    await expect(page.locator("main a, [download], header")).toHaveCount(0);
    await expect(page.locator("meta[name=robots]")).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(page.getByRole("button", { name: "Copy" })).toBeHidden();
    const response = await request.get("/portfolio.md");
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toMatch(
      /^text\/markdown(?:;|$)/i,
    );
    const bytes = await response.body();
    const content = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(bytes);
    expect(content).not.toMatch(/^\uFEFF|\r|\n\n$/);
    expect(content.endsWith("\n")).toBe(true);
    if (info.config.metadata.local)
      expect(content).toBe(readFileSync("tests/fixtures/portfolio.md", "utf8"));
    expect(await page.locator(".agent-document code").textContent()).toBe(
      content,
    );
    await expect(page.locator(".md-heading").first()).toHaveText(/^# /);
    await expect(page.locator(".md-link").first()).toHaveText(
      /\]\(https?:\/\//,
    );
    const sitemap = await request.get("/sitemap-0.xml");
    expect(await sitemap.text()).not.toMatch(/\/agent\/|\/portfolio\.md/);
    await page.getByRole("link", { name: "Agent Mode" }).click();
    await expect(page).toHaveURL("/");
  });
});

test("the selected palette carries over to the document and reacts to the system scheme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".palette button").press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-palette",
    palettes[1].id,
  );
  await expect(page.locator(".md-link").first()).toHaveCSS(
    "color",
    "rgb(134, 71, 29)",
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator(".md-link").first()).toHaveCSS(
    "color",
    "rgb(241, 173, 107)",
  );
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-palette",
    palettes[1].id,
  );
});

test("@a11y the document and all controls fit at narrow widths and enlarged text", async ({
  page,
}) => {
  await page.goto("/agent/");
  for (const width of [320, 375, 767, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    for (const size of [100, 200]) {
      const style = await page.addStyleTag({
        content: `html {font-size: ${size}%;}`,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await expect(page.locator(".agent-link")).toBeVisible({
        visible: width >= 768,
      });
      for (const action of await page
        .locator("[data-copy-markdown], .agent-link:visible")
        .all()) {
        await action.focus();
        await expect(action).toBeInViewport({ ratio: 1 });
        const box = (await action.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      await style.evaluate((node) => node.parentNode?.removeChild(node));
    }
  }
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    expect((await createAxeBuilder(page).analyze()).violations).toEqual([]);
  }
});
