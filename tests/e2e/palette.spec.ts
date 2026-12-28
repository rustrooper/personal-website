import { expect, test } from "@playwright/test";
import { palettes } from "../../src/lib/themes.ts";
import { createAxeBuilder } from "./axe.ts";

test.use({ reducedMotion: "reduce" });

test("clicking the closed stack opens it without selecting a sample", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.locator(".palette button");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("radio", { name: "Базовая" })).toBeChecked();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("hover reaches the far sample without changing selection or focus", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.locator(".palette button");
  const samples = page.getByRole("radio");
  const stamp = page.locator(".stamp");
  await stamp.focus();
  await toggle.hover();
  await expect(samples).toHaveCount(8);
  const first = (await samples.first().boundingBox())!;
  await page.mouse.move(first.x + 13, first.y + 14, { steps: 50 });
  await expect(samples.first()).toBeChecked();
  await expect(stamp).toBeFocused();
  await stamp.hover();
  await expect(page.locator("#samples")).toHaveJSProperty("inert", true);
  await toggle.hover();
  await samples.last().click();
  await expect(samples.last()).toBeChecked();
  await stamp.hover();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#samples label:visible")).toHaveCount(3);
  await expect(page.locator('[data-depth="1"]')).toHaveAttribute(
    "data-palette",
    "default",
  );
});

test("@a11y keyboard selection, Escape, Tab and outside navigation", async ({
  page,
}) => {
  await page.goto("/");
  const button = page.locator(".palette button");
  const group = page.getByRole("radiogroup", { name: "Выбрать палитру" });
  await button.press("Enter");
  await expect(group.getByRole("radio", { name: "Базовая" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(group.getByRole("radio", { name: "Палитра 8" })).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(group.getByRole("radio", { name: "Базовая" })).toBeChecked();
  await page.keyboard.press("ArrowRight");
  const sepia = group.getByRole("radio", { name: "Палитра 2" });
  await expect(sepia).toBeFocused();
  await expect(sepia).toBeChecked();
  await sepia.hover();
  await page.mouse.move(0, 0);
  await expect(sepia).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(group).toBeHidden();
  await page.keyboard.press("Space");
  await expect(sepia).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(group).toBeHidden();
  await expect(page.locator("#intro a").first()).toBeFocused();
  await button.press("Space");
  await page.keyboard.press("Shift+Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(group).toBeHidden();
  await button.press("Enter");
  await page.locator("#projects a").first().click();
  await expect(page.locator("article h1")).toBeVisible();
});

test.describe("touch", () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test("case navigation and picker targets stay separate at 100% and 200% text", async ({
    page,
  }) => {
    await page.goto("/projects/tutormate/");
    const picker = page.locator(".palette button");
    for (const size of [100, 200]) {
      await page.addStyleTag({ content: `html { font-size: ${size}% }` });
      const heading = await page.locator("h1").boundingBox();
      await picker.tap();
      const menu = (await page.locator("nav button").boundingBox())!;
      await expect(picker).toBeHidden();
      await expect(page.getByRole("radio")).toHaveCount(8);
      for (const action of await page.getByRole("radio").all()) {
        const box = (await action.boundingBox())!;
        expect(
          box.x >= menu.x + menu.width ||
            box.y >= menu.y + menu.height ||
            box.y + box.height <= menu.y,
        ).toBe(true);
      }
      expect(await page.locator("h1").boundingBox()).toEqual(heading);
      await page.locator("h1").tap();
      await expect(picker).toBeVisible();
    }
  });

  test("@a11y mobile menu and two rows of four samples are mutually exclusive", async ({
    page,
  }) => {
    await page.goto("/");
    const menu = page.locator("nav button");
    const picker = page.locator(".palette button");
    await menu.tap();
    await picker.tap();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(picker).toBeHidden();
    await page.touchscreen.tap(170, 82);
    await expect(picker).toHaveAttribute("aria-expanded", "false");
    await picker.tap();
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(8);
    for (const [i, { id, name }] of palettes.entries()) {
      const radio = radios.nth(i);
      await expect(radio).toHaveAccessibleName(name);
      await expect(radio).toBeInViewport({ ratio: 1 });
      const box = (await radio.boundingBox())!;
      expect(box.width).toBe(26);
      expect(box.height).toBe(29);
      expect(box.x).toBe(191 + (i % 4) * 27);
      expect(box.y).toBe(32.5 + (i < 4 ? 36 : 0) - (i === 0 ? 6 : 0));
      await radio.tap();
      await expect(radio).toBeChecked();
      await expect(page.locator("html")).toHaveAttribute("data-palette", id);
    }
    expect((await createAxeBuilder(page).analyze()).violations).toEqual([]);
    await menu.tap();
    await expect(picker).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
  });

  test("mobile keyboard selection returns focus to the stack on Escape", async ({
    page,
  }) => {
    await page.goto("/");
    const picker = page.locator(".palette button");
    await picker.press("Enter");
    await expect(picker).toBeHidden();
    await expect(page.getByRole("radio").first()).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio").nth(1)).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(picker).toBeFocused();
  });
});
