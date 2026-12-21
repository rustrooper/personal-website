import { expect, test } from "@playwright/test";

test("section exit is reversible and selection and focus restore its appearance", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 400 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const section = page.locator("#intro");
  const content = section.locator("[data-section-content]");
  const progress = () =>
    content.evaluate((element) =>
      Number(
        (element as HTMLElement).style.getPropertyValue("--exit-progress"),
      ),
    );
  const move = async (fraction: number) => {
    await section.evaluate((element, fraction) => {
      const { top, height } = element.getBoundingClientRect();
      scrollTo(0, scrollY + top + fraction * height);
    }, fraction);
    await expect
      .poll(progress)
      .toBeCloseTo(Math.min(1, Math.max(0, (fraction - 0.7) / 0.3)), 1);
  };
  await move(0.69);
  await move(0.85);
  await expect(content).not.toHaveCSS("transform", "none");
  await expect(content).toHaveCSS("opacity", "1");
  await move(1);
  await move(0.85);
  await section.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element.querySelector("h1")!);
    document.getSelection()!.addRange(range);
  });
  await expect.poll(progress).toBe(0);
  await expect(content).toHaveCSS("transform", "none");
  await page.evaluate(() => document.getSelection()!.removeAllRanges());
  await expect.poll(progress).toBeCloseTo(0.5, 1);
  await section
    .locator("a")
    .first()
    .evaluate((element) =>
      (element as HTMLElement).focus({ preventScroll: true }),
    );
  await expect(content).toHaveCSS("transform", "none");
  await section
    .locator("a")
    .first()
    .evaluate((element) => (element as HTMLElement).blur());
  await expect.poll(progress).toBeCloseTo(0.5, 1);
  await move(0.69);
  await expect(content).toHaveCSS("transform", "none");
  await move(0.85);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(content).toHaveCSS("transform", "none");
  await expect.poll(progress).toBe(0);
});
