import { expect, test } from "@playwright/test";
import { fixtures } from "../fixtures/portfolio.ts";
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
    } else {
      await expect(headings).toHaveText(["Технологии"]);
      expect((await article.innerText()).split(data.result!)).toHaveLength(2);
    }
    if (data.slug === "reagents") {
      await expect(article.getByRole("listitem")).toHaveText(data.technologies);
    } else {
      await expect(article.locator(".tools")).toHaveText(
        data.technologies.join(", "),
      );
    }
    await expect(
      article.getByRole("link", { name: "Открыть продукт" }),
    ).toHaveCount(data.productUrl ? 1 : 0);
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
      await expect(img).toHaveAttribute("loading", "lazy");
      await expect(img).toHaveAttribute("width", "1080");
      await expect(img).toHaveAttribute("height", "480");
      expect(
        await img.evaluate((el: HTMLImageElement) => [
          el.complete,
          el.naturalWidth,
          el.naturalHeight,
        ]),
      ).toEqual([true, 1080, 480]);
      if (image.caption)
        await expect(article.locator("figcaption")).toHaveText(image.caption);
    }
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 812 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
});
