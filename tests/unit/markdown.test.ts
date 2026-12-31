import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { renderPortfolioMarkdown } from "../../src/lib/agent/markdown";
import { highlightMarkdown } from "../../src/lib/agent/highlight";
import { selectPortfolio } from "../../src/lib/content/portfolio";
import { LOCAL_SITE_URL } from "../../src/lib/site-url";
import { fixtures } from "../fixtures/portfolio";

it("escapes all HTML-sensitive characters before highlighting", () => {
  const source =
    "# <img src=x onerror=alert(1)> &amp;\n\n[<script>](https://company.com/?a=1&b=2)\n";
  const html = highlightMarkdown(source);
  expect(html).not.toMatch(/<img|<script/);
  expect(html).toContain("&lt;img src=x onerror=alert(1)&gt; &amp;amp;");
  expect(html).toContain("&lt;script&gt;](https://company.com/?a=1&amp;b=2)");
  expect(html).toContain('class="md-heading"');
  expect(html.endsWith("\n")).toBe(true);
});

it("serializes the approved portfolio as the canonical UTF-8 document", () => {
  const { profiles, projects } = fixtures();
  const portfolio = selectPortfolio(profiles, projects.reverse(), "local");
  const expected = readFileSync(
    new URL("../fixtures/portfolio.md", import.meta.url),
    "utf8",
  );
  const result = renderPortfolioMarkdown(portfolio, LOCAL_SITE_URL);
  expect(result).toBe(expected);
  expect(renderPortfolioMarkdown(portfolio, LOCAL_SITE_URL)).toBe(result);
  expect(result).not.toMatch(
    /\r|^\uFEFF|\n\n$|К проектам|Agent Mode|Скачать portfolio/,
  );
});

it("preserves inline Markdown, escapes plain-text fields and excludes drafts", () => {
  const { profiles, projects } = fixtures();
  projects[0].data.order = 4;
  projects[0].data.title = "Интерфейс [A] & B *";
  projects[0].body = "Первый **абзац**.\r\n\r\nВторой `a < b`.\r\n";
  projects[0].data.images = undefined;
  projects[0].data.features = undefined;
  projects[0].data.result = "Единый результат.";
  projects[1].data.status = "draft";
  projects[1].data.result = "DRAFT_ONLY";
  projects[2].data.productUrl = "https://company.com/a(b)?x=1&y=2";
  const portfolio = selectPortfolio(profiles, projects, "local");
  const result = renderPortfolioMarkdown(portfolio, "https://portfolio.dev/");
  expect(result).toContain(
    "### [Интерфейс \\[A\\] & B \\*](https://portfolio.dev/projects/internal-portal/)",
  );
  expect(result).toContain("Первый **абзац**.\n\nВторой `a < b`.");
  expect(result).toContain("Единый результат.");
  expect(result).toContain("[Продукт](<https://company.com/a(b)?x=1&y=2>)");
  expect(result).toContain("### [TutorMate");
  expect(result.indexOf("### [TutorMate")).toBeLessThan(
    result.indexOf("### [Интерфейс"),
  );
  expect(result).not.toMatch(
    /DRAFT_ONLY|B2B-платформа|Каталог продукции|Макет главной страницы портала|\r/,
  );
});

it.each([{ technologyGroups: undefined }, { technologyGroups: [] }])(
  "preserves the previous document without technology groups (%j)",
  ({ technologyGroups }) => {
    const { profiles, projects } = fixtures();
    profiles[0].data.technologyGroups = technologyGroups;
    const expected = readFileSync(
      new URL("../fixtures/portfolio.md", import.meta.url),
      "utf8",
    ).replace(/## С чем я работаю\n\n[\s\S]*?(?=## Контакты)/, "");
    expect(
      renderPortfolioMarkdown(
        selectPortfolio(profiles, projects, "local"),
        LOCAL_SITE_URL,
      ),
    ).toBe(expected);
  },
);

it("keeps group and item order and escapes technology list labels and names", () => {
  const { profiles, projects } = fixtures();
  profiles[0].data.technologyGroups = [
    { label: "B *[UI]", items: ["Z_", "A`&amp;"] },
    { label: "A", items: ["**React**", "C#"] },
  ];
  const result = renderPortfolioMarkdown(
    selectPortfolio(profiles, projects, "local"),
    LOCAL_SITE_URL,
  );
  expect(result).toContain(
    "## С чем я работаю\n\n- **B \\*\\[UI\\]** — Z\\_, A\\`\\&amp;\n- **A** — \\*\\*React\\*\\*, C#\n\n## Контакты",
  );
  expect(result.indexOf("## С чем я работаю")).toBeGreaterThan(
    result.lastIndexOf("**Технологии**"),
  );
});
