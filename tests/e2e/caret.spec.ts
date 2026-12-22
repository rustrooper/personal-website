import { expect, test, type Page } from "@playwright/test";
import { fixtures } from "../fixtures/portfolio.ts";

const { words, ending } = fixtures().profiles[0].data.closing;

async function freezeClock(page: Page) {
  const time = new Date("2026-12-21T12:00:00Z");
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 1000));
}

for (const width of [320, 375, 1440]) {
  test(`full typing cycle and stable layout at ${width}px`, async ({
    page,
  }, info) => {
    test.skip(!info.config.metadata.local, "Local fixture copy");
    await page.setViewportSize({ width, height: 900 });
    await freezeClock(page);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const slot = page.locator(".ending");
    const typed = slot.locator(".typed");
    const heading = page.locator("#intro h1");
    const coordinates = () =>
      page.evaluate(() => {
        const range = document.createRange();
        const prefix = document.querySelector("#intro h1 strong:last-child")!;
        range.setStart(prefix, 0);
        range.setEndBefore(prefix.querySelector(".ending")!);
        const rects = Array.from(range.getClientRects());
        rects.push(
          ...Array.from(
            document.querySelectorAll(".ending, #intro .actions, #projects"),
            (element) => element.getBoundingClientRect(),
          ),
        );
        return rects.flatMap(({ x, y, width, height }) => [
          x,
          y,
          width,
          height,
        ]);
      });
    const initial = await coordinates();
    async function checkLayout() {
      const current = await coordinates();
      expect(current).toHaveLength(initial.length);
      expect(
        Math.max(...current.map((value, i) => Math.abs(value - initial[i]))),
      ).toBeLessThanOrEqual(1);
      await expect(heading).toHaveAccessibleName(new RegExp(words[0] + "\\.$"));
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }

    for (let index = 0; index < words.length; index++) {
      const word = words[index];
      const next = words[(index + 1) % words.length];
      await expect(typed).toHaveText(word + ending);
      await page.clock.runFor(2299);
      await expect(typed).toHaveText(word + ending);
      await page.clock.runFor(1);
      await expect(typed).toHaveText(word.slice(0, -1));
      await checkLayout();
      await page.clock.runFor(55 * (word.length - 1));
      await expect(typed).toHaveText("");
      await checkLayout();
      await page.clock.runFor(219);
      await expect(typed).toHaveText("");
      await page.clock.runFor(1);
      await expect(typed).toHaveText(next[0]);
      await page.clock.runFor(95 * (next.length - 1));
      await expect(typed).toHaveText(next + ending);
      await checkLayout();
    }
  });
}

test("pause, reduced motion, visibility and return preserve a complete word", async ({
  page,
}) => {
  await freezeClock(page);
  await page.goto("/");
  const slot = page.locator(".ending");
  const typed = slot.locator(".typed");
  const button = page.locator(".caret-pause");
  await page.clock.runFor(2355);
  await expect(typed).toHaveText(words[0].slice(0, -2));
  await button.press("Enter");
  await expect(button).toHaveAccessibleName("Продолжить анимацию");
  await expect(typed).toHaveText(words[0] + ending);
  expect(await slot.getAttribute("data-running")).toBeNull();
  await page.clock.runFor(10000);
  await expect(typed).toHaveText(words[0] + ending);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(button).toBeVisible();
  await expect(typed).toBeVisible();
  await expect(button).toHaveAccessibleName("Продолжить анимацию");

  await page.goto("/agent/");
  await page.goBack();
  await expect(button).toHaveAccessibleName("Продолжить анимацию");
  await button.press("Space");
  await expect(button).toHaveAccessibleName("Остановить анимацию");
  await page.clock.runFor(2300);
  await expect(typed).toHaveText(words[0].slice(0, -1));

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(typed).toHaveText(words[0] + ending);
  await page.clock.runFor(10000);
  expect(await slot.getAttribute("data-running")).toBeNull();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.runFor(2300);
  await expect(typed).toHaveText(words[0].slice(0, -1));
});

test("typing and blinking continue across reduced motion changes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await freezeClock(page);
  await page.goto("/");
  const slot = page.locator(".ending");
  const typed = slot.locator(".typed");
  await expect(slot).toHaveAttribute("data-running", "");
  await expect(page.locator(".caret-pause")).toBeVisible();
  await expect(typed).toHaveText(words[0] + ending);
  await expect
    .poll(() =>
      typed.evaluate((node) => getComputedStyle(node, "::after").animationName),
    )
    .toBe("caret-blink");
  await page.clock.runFor(2300);
  await expect(typed).toHaveText(words[0].slice(0, -1));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(typed).toHaveText(words[0].slice(0, -1));
  await page.clock.runFor(55);
  await expect(typed).toHaveText(words[0].slice(0, -2));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(typed).toHaveText(words[0].slice(0, -2));
  await page.clock.runFor(55 * (words[0].length - 2) + 220);
  await expect(typed).toHaveText(words[1][0]);
  await page.clock.runFor(95 * (words[1].length - 1));
  await expect(typed).toHaveText(words[1] + ending);
});

test("without scripts the first word is readable and the pause button is hidden", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto("/");
    await expect(page.locator(".ending .original")).toHaveText(
      words[0] + ending,
    );
    await expect(page.locator(".ending .original")).toBeVisible();
    await expect(page.locator(".caret-pause")).toBeHidden();
  } finally {
    await page.close();
  }
});
