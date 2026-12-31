import { expect, test } from "@playwright/test";
import { fixtures } from "../fixtures/portfolio.ts";

test("static intro, project order and contacts match the collection", async ({
  page,
}, info) => {
  test.skip(!info.config.metadata.local, "Local fixture copy");
  const { projects, profiles } = fixtures();
  const { intro, role, city, contacts, closing } = profiles[0].data;
  const response = await page.goto("/");
  const html = await response!.text();
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html).toContain(intro);
  const resume = page.getByRole("navigation").getByRole("link", {
    name: "Резюме",
    includeHidden: true,
  });
  await expect(resume).toHaveAttribute("href", "/resume.pdf");
  const pdf = await page.request.get("/resume.pdf");
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()["content-type"]).toMatch(/^application\/pdf\b/i);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  const title = page.locator("h1");
  await expect(title).toHaveAccessibleName(
    "Привет, я Даниил, " +
      role +
      " из " +
      city +
      ". " +
      intro +
      " " +
      closing.prefix +
      " " +
      closing.words[0] +
      closing.ending,
  );
  await expect(title.locator("strong")).toHaveCount(3);
  await expect(page.locator("#intro a")).toHaveAttribute(
    "href",
    profiles[0].data.telegram,
  );
  const items = page.locator("#projects li");
  const sorted = projects
    .filter(({ data }) => data.status === "published")
    .sort((a, b) => a.data.order - b.data.order);
  await expect(items).toHaveCount(sorted.length);
  for (const [index, { data }] of sorted.entries()) {
    const item = items.nth(index);
    const link = item.getByRole("link");
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("id", "project-" + data.slug);
    await expect(link).toHaveAttribute("href", "/projects/" + data.slug + "/");
    const label = data.shortTitle ?? data.title;
    await expect(link).toHaveAccessibleName(label);
    await expect(item).toHaveText(data.summary);
    const start = data.summary.indexOf(label);
    expect(start).toBeGreaterThan(0);
    expect(data.summary.slice(0, start)).not.toMatch(/[.!?]/);
    expect(html).toContain(data.summary.slice(0, start).trim());
    expect(html).toContain(data.summary.slice(start + label.length).trim());
  }
  const groups = profiles[0].data.technologyGroups ?? [];
  const technologies = page.locator("#technologies");
  await expect(technologies).toHaveCount(groups.length ? 1 : 0);
  if (groups.length) {
    await expect(technologies.getByRole("heading")).toHaveText(
      "С чем я работаю",
    );
    const rows = technologies.locator("dl > div");
    await expect(rows).toHaveCount(groups.length);
    for (const [index, { label, items }] of groups.entries()) {
      await expect(rows.nth(index).locator("dt")).toHaveText(label);
      await expect(rows.nth(index).locator("dd")).toHaveText(items.join(" "));
    }
    await expect(technologies.locator("a, button, [tabindex]")).toHaveCount(0);
    expect(html).toContain("С чем я работаю");
  } else {
    expect(html).not.toContain("С чем я работаю");
  }
  await expect(page.locator("#contacts p")).toHaveText(
    contacts.before + " " + contacts.link + contacts.after,
  );
  const list = page.locator("#contacts .contact-list");
  await expect(list.locator(".address")).toHaveText(profiles[0].data.email!);
  await expect(list.locator("summary")).toHaveAccessibleName("Почта");
  await expect(
    list.getByRole("link", { name: /Telegram · @simonovDD/ }),
  ).toHaveAttribute("href", profiles[0].data.telegram);
  await expect(
    list.getByRole("link", { name: /GitHub · rustrooper/ }),
  ).toHaveAttribute("href", profiles[0].data.github);
});

test("email copy keeps focus and allows manual selection and retry after denial", async ({
  page,
}, info) => {
  test.skip(!info.config.metadata.local, "Local contact data");
  await page.addInitScript(() => {
    let denied = true;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(value: string) {
          if (denied) {
            denied = false;
            throw new DOMException("Denied", "NotAllowedError");
          }
          Object.assign(window, { copied: value });
        },
      },
    });
  });
  await page.goto("/");
  const row = page.locator("#contacts .email");
  const mailto = row.getByRole("link");
  const envelope = page.locator("#contacts summary");
  const copy = row.getByRole("button", { name: /Скопировать адрес/ });
  const status = row.getByRole("status");
  await expect(row).toBeHidden();
  await page.locator("#contacts .key").first().focus();
  await page.keyboard.press("Tab");
  await expect(envelope).toBeFocused();
  await expect(envelope).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(mailto).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(copy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("Скопируйте вручную");
  await expect(copy).toBeFocused();
  await expect(row.locator(".address")).toHaveCSS("user-select", "all");
  await copy.press("Space");
  await expect(status).toHaveText("Скопировано");
  expect(await page.evaluate(() => Reflect.get(window, "copied"))).toBe(
    fixtures().profiles[0].data.email,
  );
  await expect(copy.locator(".check")).toBeVisible();
  await expect(copy).toBeFocused();
  await expect(status).toBeEmpty();
  await expect(copy.locator(".copy")).toBeVisible();
  await expect(mailto).toHaveAttribute(
    "href",
    "mailto:" + fixtures().profiles[0].data.email,
  );
});

test("UI04 fits all widths and requests no case artwork or font files", async ({
  page,
}) => {
  const assets: string[] = [];
  page.on("request", (request) => {
    if (["image", "font"].includes(request.resourceType()))
      assets.push(request.url());
  });
  await page.goto("/");
  const portrait = page.locator("#intro img");
  await expect(portrait).toHaveAttribute("alt", "Портрет Даниила Симонова");
  await expect(portrait).toBeVisible();
  await expect
    .poll(() => portrait.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [399, 812],
    [400, 812],
    [660, 812],
    [661, 812],
    [767, 1024],
    [768, 1024],
    [1024, 768],
    [1159, 900],
    [1160, 900],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const column = await page.locator("main").boundingBox();
    expect(column?.width).toBe(Math.min(720, width - 48));
    const photo = await portrait.boundingBox();
    const diameter = width >= 768 ? 120 : 88;
    expect(photo?.width).toBe(diameter);
    expect(photo?.height).toBe(diameter);
    expect(photo!.x + photo!.width).toBeCloseTo(column!.x + column!.width);
    const fits = await page
      .locator(
        "h1,#projects a, .actions, #technologies dt, #technologies dd, .contact-list",
      )
      .evaluateAll((nodes) =>
        nodes.every((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    expect(fits).toBe(true);
    if (width === 375 || width === 1440) {
      await expect(page.locator("h1")).toBeInViewport({ ratio: 1 });
      await expect(page.locator("#intro .actions")).toBeInViewport({
        ratio: 1,
      });
      await expect(page.locator("#intro a")).toHaveText([
        "Написать в Telegram",
      ]);
      const nav = page.getByRole("navigation");
      if (width === 375) await nav.getByRole("button").click();
      await expect(nav.getByRole("link", { name: "Резюме" })).toBeInViewport({
        ratio: 1,
      });
      if (width === 375) await page.keyboard.press("Escape");
    }
  }
  expect(assets.length).toBeGreaterThan(0);
  expect(
    assets.every((url) =>
      /^\/_astro\/daniil-simonov-portrait\.[\w-]+\.webp$/.test(
        new URL(url).pathname,
      ),
    ),
  ).toBe(true);
});

test("technology rows reveal brand colors and icons without moving text", async ({
  page,
}, info) => {
  test.skip(
    !info.config.metadata.local ||
      !fixtures().profiles[0].data.technologyGroups?.length,
    "Local technology groups",
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.goto("/");
  const row = page.locator("#technologies dl > div").first();
  const icons = row.locator(".technology-icons");
  const text = row.locator("dd > span").first();
  const javascript = text.getByText("JavaScript", { exact: true });
  const typescript = text.getByText("TypeScript", { exact: true });
  await row.scrollIntoViewIfNeeded();
  await expect(javascript).toHaveCSS("color", "rgb(44, 44, 44)");
  await expect(icons).toHaveCSS("opacity", "0");
  await expect(icons).toHaveCSS("transition-duration", "0.15s");
  const before = await text.boundingBox();
  const background = await row.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await row.hover();
  await expect(icons).toHaveCSS("opacity", "1");
  await expect(javascript).toHaveCSS("color", "rgb(117, 87, 0)");
  await expect(typescript).toHaveCSS("color", "rgb(34, 92, 159)");
  await expect(text).toHaveCSS("color", "rgb(44, 44, 44)");
  await expect(row).not.toHaveCSS("background-color", background);
  expect(await text.boundingBox()).toEqual(before);
  for (const icon of await icons.locator("svg").all()) {
    await expect(icon).toHaveAttribute("aria-hidden", "true");
    const box = await icon.boundingBox();
    expect(box?.width).toBe(16);
    expect(box?.height).toBe(16);
  }
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await expect(javascript).toHaveCSS("color", "rgb(247, 223, 30)");
  await expect(typescript).toHaveCSS("color", "rgb(118, 185, 255)");
  await expect(icons).toHaveCSS("transition-duration", "0s");
  await page.mouse.move(0, 0);
  await expect(icons).toHaveCSS("opacity", "0");
  await expect(javascript).toHaveCSS("color", "rgb(245, 245, 244)");
  await page.setViewportSize({ width: 767, height: 1024 });
  await expect(javascript).toHaveCSS("color", "rgb(247, 223, 30)");
  await row.hover();
  await expect(icons).toHaveCSS("display", "none");
  await expect(row).toHaveCSS("background-color", background);
  await expect(javascript).toHaveCSS("color", "rgb(247, 223, 30)");
  await page.setViewportSize({ width: 768, height: 1024 });
  await row.hover();
  await expect(icons).toHaveCSS("opacity", "1");
  await expect(javascript).toHaveCSS("color", "rgb(247, 223, 30)");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(javascript).toHaveCSS(
    "color",
    await text.evaluate((el) => getComputedStyle(el).color),
  );
});

test.describe("technology list on touch", () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });

  test("brand colors stay visible without hover or a tap", async ({
    page,
  }, info) => {
    test.skip(
      !info.config.metadata.local ||
        !fixtures().profiles[0].data.technologyGroups?.length,
      "Local technology groups",
    );
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const row = page.locator("#technologies dl > div").first();
    const javascript = row.getByText("JavaScript", { exact: true });
    for (const width of [375, 1024]) {
      await page.setViewportSize({ width, height: 812 });
      await expect(javascript).toHaveCSS("color", "rgb(117, 87, 0)");
      await row.tap();
      await expect(javascript).toHaveCSS("color", "rgb(117, 87, 0)");
      await expect(row.locator(".technology-icons")).toHaveCSS(
        "display",
        "none",
      );
      await expect(row).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    }
    await page.emulateMedia({ forcedColors: "active" });
    await expect(javascript).toHaveCSS(
      "color",
      await row.locator("dd").evaluate((el) => getComputedStyle(el).color),
    );
  });
});
