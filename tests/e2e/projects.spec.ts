import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fixtures } from "../fixtures/portfolio.ts";

const imageSizes: Record<string, [number, number]> = {
  "/projects/procurement-portal.png": [1091, 453],
  "/projects/approval.svg": [1080, 688],
  "/projects/tutormate.png": [1490, 779],
};

test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });

test("direct case URLs include the complete approved story without scripts", async ({
  page,
}, info) => {
  test.skip(!info.config.metadata.local, "Local fixture copy");
  const { projects } = fixtures();
  for (const { data, body } of projects.filter(
    (p) => p.data.status === "published",
  )) {
    const response = await page.goto("/projects/" + data.slug + "/");
    expect(response?.status()).toBe(200);
    const article = page.getByRole("article");
    await expect(article.locator("h1")).toHaveText(data.title);
    await expect(article.locator("h1")).toHaveAttribute(
      "data-title",
      data.slug,
    );
    for (const paragraph of body.trim().split(/\r?\n\r?\n/)) {
      await expect(article.getByText(paragraph, { exact: true })).toHaveCount(
        1,
      );
    }
    const headings = article.getByRole("heading", { level: 2 });
    await expect(article.locator("dl dt")).toHaveText(
      data.metrics?.map(({ label }) => label) ?? [],
    );
    await expect(article.locator("dl dd")).toHaveText(
      data.metrics?.map(({ value }) => value) ?? [],
    );
    if (data.features) {
      await expect(headings).toHaveText(["Что реализовано", "Технологии"]);
      await expect(article.getByRole("heading", { level: 3 })).toHaveText(
        data.features.map((feature) => feature.title),
      );
      await expect(article.locator("h3 + p")).toHaveText(
        data.features.map((feature) => feature.description),
      );
      await expect(article.getByRole("listitem")).toHaveText(data.technologies);
    } else {
      await expect(headings).toHaveText(["Технологии"]);
      expect((await article.innerText()).split(data.result!)).toHaveLength(2);
      await expect(article.locator(".tools")).toHaveText(
        data.technologies.join(", "),
      );
    }
    const product = article.getByRole("link", { name: "Открыть продукт" });
    if (data.productUrl)
      await expect(product).toHaveAttribute("href", data.productUrl);
    else await expect(product).toHaveCount(0);
    await expect(article.locator(".actions a")).toHaveText([
      "К проектам",
      "Написать в Telegram",
      "Резюме",
    ]);
    await expect(article.locator("figure")).toHaveCount(
      data.images?.length ?? 0,
    );
    for (const image of data.images ?? []) {
      const img = article.getByRole("img", { name: image.alt });
      const original = article.getByRole("link", {
        name: "Открыть оригинал — " + (image.caption ?? image.alt),
      });
      const href = await original.getAttribute("href");
      const response = await page.request.get(href!);
      expect(
        (await response.body()).equals(
          readFileSync("tests/fixtures/assets" + image.src),
        ),
      ).toBe(true);
      await expect(img).toHaveAttribute("loading", "lazy");
      const [width, height] = imageSizes[image.src];
      await expect(img).toHaveAttribute("width", String(width));
      await expect(img).toHaveAttribute("height", String(height));
      await img.evaluate((el: HTMLImageElement) => el.decode());
      expect(
        await img.evaluate((el: HTMLImageElement) => [
          el.complete,
          el.naturalWidth,
          el.naturalHeight,
        ]),
      ).toEqual([true, width, height]);
      if (image.caption)
        await expect(
          article
            .locator("figure")
            .filter({ has: page.getByAltText(image.alt) })
            .locator("figcaption"),
        ).toContainText(image.caption);
    }
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 812 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
});

test("the procurement screenshot opens the original with keyboard or pointer", async ({
  page,
}, info) => {
  test.skip(!info.config.metadata.local, "Local screenshot");
  await page.goto("/projects/reagents/");
  const link = page.getByRole("link", { name: /Открыть оригинал/ });
  const image = page.locator("figure img");
  const metrics = page.locator("article dl");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  if (await page.evaluate(() => CSS.supports("animation-timeline: view()"))) {
    await expect(metrics).toHaveCSS("animation-name", "metrics-rise");
  }
  await link.focus();
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect(image).toHaveCSS("translate", "0px -3px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(metrics).toHaveCSS("animation-name", "none");
  await expect(image).toHaveCSS("translate", "none");
  const original = await link.getAttribute("href");
  expect(original).toMatch(/\.png$/);
  await link.press("Enter");
  await expect(page).toHaveURL(original!);
  await page.goBack();
  const box = (await image.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(original!);
});
