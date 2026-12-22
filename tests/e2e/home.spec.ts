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
  const title = page.locator("h1");
  await expect(title).toHaveAccessibleName(
    "Привет, Я Даниил, " +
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
    await expect(link).toHaveAccessibleName(data.title);
    await expect(item).toHaveText(data.title + " " + data.summary);
    expect(html).toContain(data.summary);
  }
  await expect(page.locator("#contacts p")).toHaveText(
    contacts.before + " " + contacts.link + contacts.after,
  );
  await expect(page.locator("#contacts .actions a")).toHaveText([
    "GitHub",
    "Резюме",
  ]);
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
      .locator("h1,#projects a, .actions")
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
