import { expect, test } from "@playwright/test";
import {
  LOCAL_SITE_URL,
  requireReleaseSiteUrl,
} from "../../src/lib/site-url.ts";

test.use({ javaScriptEnabled: false });

test("canonical, Open Graph and sitemap use one site and only public routes", async ({
  page,
  request,
}, info) => {
  const local = info.config.metadata.local;
  const site = local
    ? LOCAL_SITE_URL
    : requireReleaseSiteUrl(process.env.SITE_URL);
  const absolute = (path: string) => new URL(path, site).href;
  await page.goto("/");
  const paths = [
    "/",
    ...(await page
      .locator("#projects a")
      .evaluateAll((links) =>
        links.map((link) => (link as HTMLAnchorElement).pathname),
      )),
  ];
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const og = (name: string) => page.locator('meta[property="og:' + name + '"]');
  for (const path of paths) {
    const response = await page.goto(path);
    expect([200, 304]).toContain(response?.status());
    const title = await page.title();
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(title).toMatch(/[а-я]/i);
    expect(description).toMatch(/[а-я]/i);
    titles.add(title);
    descriptions.add(description!);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      absolute(path),
    );
    await expect(
      page.locator('meta[name="robots"][content="noindex"]'),
    ).toHaveCount(local ? 1 : 0);
    await expect(og("url")).toHaveAttribute("content", absolute(path));
    await expect(og("title")).toHaveAttribute("content", title);
    await expect(og("description")).toHaveAttribute("content", description!);
    await expect(og("locale")).toHaveAttribute("content", "ru_RU");
    await expect(og("type")).toHaveAttribute(
      "content",
      path === "/" ? "website" : "article",
    );
    await expect(og("image:alt")).toHaveAttribute("content", /\S/);
    const image = new URL((await og("image").getAttribute("content"))!);
    expect(image.origin).toBe(new URL(site).origin);
    const cover = await request.get(image.pathname);
    expect(cover.status()).toBe(200);
    expect(cover.headers()["content-type"]).toMatch(/^image\//);
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain(
    "Sitemap: " + absolute("/sitemap-index.xml"),
  );
  async function locations(path: string) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    return Array.from(
      (await response.text()).matchAll(/<loc>(.*?)<\/loc>/g),
      (match) => match[1],
    ).sort();
  }
  expect(await locations("/sitemap-index.xml")).toEqual([
    absolute("/sitemap-0.xml"),
  ]);
  expect(await locations("/sitemap-0.xml")).toEqual(paths.map(absolute).sort());
});

test("unknown addresses and unpublished cases have a real 404 with a way out", async ({
  page,
}) => {
  for (const url of ["/missing/", "/projects/hidden/"]) {
    const response = await page.goto(url);
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("Страница не найдена.");
    await expect(page.locator("meta[name=robots]")).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(page.locator("link[rel=canonical]")).toHaveCount(0);
    await page.getByRole("link", { name: "К проектам" }).click();
    await expect(page).toHaveURL("/#projects");
  }
});
