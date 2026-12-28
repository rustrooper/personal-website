import { expect, test } from "@playwright/test";
import { palettes } from "../../src/lib/themes.ts";

// DESIGN.md, light paper/accent and dark paper/accent in sample order.
const colors = [
  ["ffffff", "b42532", "1c1917", "ff7979"],
  ["faf1e1", "86471d", "261e18", "f1ad6b"],
  ["eff5ff", "1035ab", "101c3c", "a9c7ff"],
  ["fff0f1", "95183a", "331520", "ffadc5"],
  ["eaf6ed", "176443", "152821", "91eab6"],
  ["ffece3", "b73312", "36190e", "ffab8b"],
  ["fff8d8", "865506", "292410", "ffd25a"],
  ["efeff0", "515867", "181a20", "c0c6d5"],
];

// Normalize computed rgb() and color(srgb ...) values to 8-bit sRGB.
async function frames(duration: number) {
  const ctx = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true })!;
  function hex(color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3))
      .map((channel) => channel.toString(16).padStart(2, "0"))
      .join("");
  }
  const style = (selector: string) =>
    getComputedStyle(document.querySelector(selector)!);
  const start = performance.now();
  const results = [];
  do {
    await new Promise(requestAnimationFrame);
    const agent = document.body.classList.contains("agent-page");
    const link = agent ? null : style("main a:not(.work, .telegram-key)");
    results.push({
      paper: hex(style("body").backgroundColor),
      ink: hex(style("body").color),
      muted: !agent && hex(style("nav a:last-child").color),
      focus: hex(
        style(agent ? ".agent-link" : "#samples label:has(:checked)")
          .outlineColor,
      ),
      link: link && hex(link.color),
      underline: link && hex(link.textDecorationColor),
      plane:
        document.querySelector(".telegram-key") &&
        hex(
          getComputedStyle(
            document.querySelector(".telegram-key .key-icon")!,
            "::after",
          ).backgroundColor,
        ),
      greeting:
        document.querySelector(".greeting") && hex(style(".greeting").color),
      word: document.querySelector(".ending") && hex(style(".ending").color),
      marker:
        document.querySelector(".md-marker") && hex(style(".md-marker").color),
      markdownLink:
        document.querySelector(".md-link") && hex(style(".md-link").color),
    });
  } while (performance.now() - start < duration);
  return results;
}

function luminance(hex: string) {
  const [r, g, b] = hex.match(/../g)!.map((pair) => {
    const c = parseInt(pair, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function checkContrast({
  paper,
  ...tokens
}: Awaited<ReturnType<typeof frames>>[number]) {
  for (const [name, value] of Object.entries(tokens)) {
    if (!value) continue;
    const a = luminance(paper);
    const b = luminance(value);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    expect(ratio, name + " #" + value + " on #" + paper).toBeGreaterThanOrEqual(
      ["focus", "underline", "plane"].includes(name) ? 3 : 4.5,
    );
  }
}

test("@a11y all 16 color schemes on home, case and Agent Mode with visible focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/projects/tutormate/", "/agent/"]) {
    const agent = path === "/agent/";
    const toggle = page.getByRole("switch", { name: "Agent Mode" });
    await page.goto(agent ? "/" : path);
    await page.locator(".palette button").press("Enter");
    for (const [index, palette] of palettes.entries()) {
      const current = page.getByRole("radio", { name: palette.name });
      await expect(current).toBeChecked();
      await expect(current).toBeFocused();
      await expect(page.locator("#samples label:has(:checked)")).toHaveCSS(
        "outline-style",
        "solid",
      );
      if (agent) {
        await page.keyboard.press("Escape");
        await toggle.press("Enter");
        await expect(toggle).toBeChecked();
        await toggle.focus();
        await expect(toggle).toHaveCSS("outline-style", "solid");
      }
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme });
        const [frame] = await page.evaluate(frames, 0);
        const dark = colorScheme === "dark";
        const [paper, focus] = colors[index].slice(dark ? 2 : 0);
        expect(frame).toMatchObject({
          paper,
          focus,
          ink: dark ? "f5f5f4" : "2c2c2c",
        });
        if (path === "/") {
          expect(frame.plane).toBe("268fce");
          expect(frame.greeting).toBe(focus);
          expect(frame.word).toBe(focus);
        }
        if (agent) {
          expect(frame.markdownLink).toBe(focus);
          expect(frame.marker).toBeTruthy();
        }
        checkContrast(frame);
      }
      if (agent) {
        await toggle.press("Enter");
        await expect(toggle).not.toBeChecked();
        await page.locator(".palette button").press("Enter");
      }
      await page.keyboard.press("ArrowRight");
    }
    expect(
      await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (animation) =>
                !(
                  animation instanceof CSSAnimation &&
                  ["caret-blink", "agent-track", "agent-slide"].includes(
                    animation.animationName,
                  )
                ),
            ).length,
      ),
    ).toBe(0);
  }
});

test("stagger only on opening, simultaneous return, no layout shift", async ({
  page,
}) => {
  await page.goto("/");
  const initial = await page.locator("h1").boundingBox();
  const labels = page.locator("#samples label");
  for (const open of [true, false]) {
    if (open) await page.locator(".palette button").press("Enter");
    else await page.keyboard.press("Escape");
    const timings = await labels.evaluateAll(async (nodes) => {
      const result = nodes.map((node) => {
        const move = node
          .getAnimations()
          .find((a) => (a as CSSTransition).transitionProperty === "transform");
        const timing = move?.effect?.getTiming();
        return timing && [timing.duration, Math.round(timing.delay!)];
      });
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => a instanceof CSSTransition)
          .map((a) => a.finished),
      );
      return result;
    });
    expect(timings).toEqual(palettes.map((_, i) => [380, open ? i * 22 : 0]));
    await expect(page.locator("#samples label:visible")).toHaveCount(
      open ? 8 : 3,
    );
    expect(await page.locator("h1").boundingBox()).toEqual(initial);
  }
});

test("@a11y contrast during rapid changes, live scheme and motion preferences", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".palette button").press("Enter");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    const durations = await page.evaluate(() =>
      document.documentElement
        .getAnimations()
        .map((a) => a.effect?.getTiming().duration),
    );
    expect(durations).toContain(320);
    const samples = await page.evaluate(frames, 370);
    expect(new Set(samples.map((f) => f.paper)).size).toBeGreaterThan(1);
    samples.forEach(checkContrast);
    expect(samples.at(-1)?.paper).toBe(
      colorScheme === "light" ? "fff0f1" : "292410",
    );
  }
  await page.keyboard.press("ArrowRight");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(239, 239, 240)",
  );
  expect(
    await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (animation) =>
              !(
                animation instanceof CSSAnimation &&
                animation.animationName === "caret-blink"
              ),
          ).length,
    ),
  ).toBe(0);
});
