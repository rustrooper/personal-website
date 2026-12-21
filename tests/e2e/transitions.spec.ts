import { expect, test } from "@playwright/test";

test("the selected title is the only named native transition and returns to the list", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    addEventListener("pagereveal", (event) => {
      event.viewTransition?.ready
        .then(() => {
          const names = Array.from(
            document.querySelectorAll("[data-title]"),
            (element) => getComputedStyle(element).viewTransitionName,
          ).filter((name) => name !== "none");
          sessionStorage.setItem("transition-names", JSON.stringify(names));
        })
        .catch(() => {});
    });
  });
  await page.goto("/");
  const link = page.locator("#projects a").nth(1);
  const slug = await link.getAttribute("data-project");
  await link.focus();
  await link.press("Enter");
  await expect(page.locator("article h1")).toHaveAttribute("data-title", slug!);
  const supported = await page.evaluate(
    () =>
      "PageRevealEvent" in window &&
      CSS.supports("view-transition-name", "project-test"),
  );
  if (supported) {
    await expect
      .poll(() =>
        page.evaluate(() => sessionStorage.getItem("transition-names")),
      )
      .toBe(JSON.stringify(["project-" + slug]));
  }
  await expect(page.locator("article h1")).toHaveCSS(
    "view-transition-name",
    "none",
  );
  await page.goBack();
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => sessionStorage.removeItem("transition-names"));
  await link.press("Enter");
  await expect(page.locator("article h1")).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("transition-names")),
  ).toBeNull();
});
