import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });
for (const index of [1, -1]) {
  for (const back of [true, false]) {
    test(
      "keyboard return from project " +
        index +
        (back ? " via history" : " via link after reload"),
      async ({ page }) => {
        await page.goto("/");
        const link = page.locator("#projects a").nth(index);
        await link.focus();
        await expect(link).toBeInViewport({ ratio: 1 });
        const top = (await link.boundingBox())!.y;
        await link.press("Enter");
        await expect(page.locator("article h1")).toBeVisible();
        if (back) await page.goBack();
        else {
          await page.reload();
          await page.locator("a[data-return]").press("Enter");
        }
        await expect(link).toBeFocused();
        await expect
          .poll(async () => Math.abs((await link.boundingBox())!.y - top))
          .toBeLessThanOrEqual(8);
      },
    );
  }
}
test("a change of width restores a visible project link", async ({ page }) => {
  await page.goto("/");
  const link = page.locator("#projects a").last();
  await link.click();
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.locator("a[data-return]").click();
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport({ ratio: 1 });
});

test("direct entry does not go back to an unrelated page", async ({ page }) => {
  await page.goto("/projects/reagents/");
  await page.goto("/projects/internal-portal/");
  await page.locator("a[data-return]").click();
  await expect(page).toHaveURL("/#projects");
  await expect(page.locator("#projects")).toBeInViewport();
});

test("opening a new tab leaves the source alone and uses the ordinary anchor", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const tab = context.waitForEvent("page");
  await page
    .locator("#projects a")
    .last()
    .click({ modifiers: ["ControlOrMeta"] });
  const project = await tab;
  await expect(page).toHaveURL("/");
  await expect(project.locator("article h1")).toBeVisible();
  await project.locator("a[data-return]").click();
  await expect(project).toHaveURL("/#projects");
  await project.close();
});

test.describe("native navigation", () => {
  test.use({ javaScriptEnabled: false });
  test("return is a working section link without scripts", async ({ page }) => {
    await page.goto("/");
    await page.locator("#projects a").nth(1).click();
    await page.locator("a[data-return]").click();
    await expect(page).toHaveURL("/#projects");
    await expect(page.locator("#projects")).toBeInViewport();
  });
});
