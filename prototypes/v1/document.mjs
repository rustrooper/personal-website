import { profile, projects } from "./content.mjs";

export function portfolioMarkdown(origin) {
  const { name, positioning, intro, closing, words, ending, contactBefore, contactLink,
    contactAfter, telegram, github } = profile;
  const sections = [
    `# ${name} — ${positioning}`,
    `${intro} **${closing} ${words[0]} ${ending}**`,
    "## Проекты",
  ];
  for (const { title, slug, paragraphs, productUrl, technologies } of projects) {
    const [first, ...rest] = paragraphs;
    sections.push(
      `### [${title}](${origin}/projects/${slug}/)`,
      productUrl ? first.replace(title, `[${title}](${productUrl})`) : first,
      ...rest,
      `**Технологии** · ${technologies.join(", ")}`,
    );
  }
  sections.push(
    "## Контакты",
    `${contactBefore} [${contactLink}](${telegram})${contactAfter}`,
    `[GitHub](${github}) · [Резюме](${origin}/resume/)`,
  );
  return sections.join("\n\n") + "\n";
}

export function highlight(markdown) {
  return markdown.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replace(/\[[^\]\n]+\]\([^)\n]+\)|^#+|\*\*/gm, (token) => {
      const type = token.startsWith("[") ? "link" : "mark";
      return `<span class="md-${type}">${token}</span>`;
    })
    .replace(/^<span class="md-mark">#+<\/span> .+$/gm, '<span class="md-heading">$&</span>');
}

// Временная цель ссылки до согласования публичной версии резюме.
export function previewResume(back) {
  return `<!doctype html><html lang="ru"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Резюме · Локальное превью</title>
    <style>
      @media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }
      html{color-scheme:light dark;font:18px/1.5 system-ui,sans-serif}
      main{max-width:38rem;margin:auto;padding:2rem 1rem}
      h1{line-height:1.1;margin-bottom:0} h2{font-size:1.15rem;margin:2rem 0 0}
      a{color:inherit;text-underline-offset:.2em}
      aside{padding:1rem 0;border-block:1px solid;font-size:.9rem}
    </style>
    <main>
      <a href="${back}">← Вернуться к сайту</a>
      <h1>${profile.name}</h1>
      <p>${profile.positioning} · Петербург</p>
      <aside>Локальное превью резюме по материалам портфолио. Публичный файл ещё не согласован.</aside>
      ${projects.map(({ title, summary, technologies }) => `
        <h2>${title}</h2><p>${summary}</p><p>${technologies.join(", ")}</p>`).join("")}
    </main></html>`;
}
