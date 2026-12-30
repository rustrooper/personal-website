import type { Portfolio } from "../content/portfolio";

// https://spec.commonmark.org/0.31.2/#backslash-escapes
// Plain-text fields must not introduce Markdown formatting.
function plain(value: string) {
  return value
    .replace(/[\\`*_{}\[\]<>~]/g, "\\$&")
    .replace(/&(?=#?\w+;)/g, "\\&")
    .replace(/^( {0,3})(#{1,6}|-+|=+|\+)(?=\s|$)/gm, "$1\\$2")
    .replace(/^( {0,3}\d+)([.)])(?=\s)/gm, "$1\\$2");
}

export function renderPortfolioMarkdown(
  portfolio: Portfolio,
  siteUrl: URL | string,
) {
  const { profile, projects } = portfolio;
  const link = (label: string, href: string) => {
    const url = new URL(href, siteUrl).href.replace(/&(?=#?\w+;)/g, "\\&");
    // https://spec.commonmark.org/0.31.2/#link-destination
    const destination = /[()]/.test(url) ? `<${url}>` : url;
    return `[${plain(label)}](${destination})`;
  };
  const blocks = [
    `# ${plain(profile.name)} — ${plain(profile.positioning)}`,
    `${plain(profile.intro)} **${plain(profile.closing.prefix + " " + profile.closing.words[0] + profile.closing.ending)}**`,
    "## Проекты",
  ];

  for (const project of projects) {
    blocks.push(
      `### ${link(project.title, project.href)}`,
      project.body.trim(),
    );
    for (const image of project.images ?? []) {
      blocks.push(
        plain([image.caption, image.alt].filter(Boolean).join(" — ")),
      );
    }
    if (project.metrics) {
      blocks.push(
        project.metrics
          .map(({ label, value }) => `- **${plain(label)}** — ${plain(value)}`)
          .join("\n"),
      );
    }
    if (project.features) {
      blocks.push("#### Что реализовано");
      for (const { title, description } of project.features) {
        blocks.push(`**${plain(title)}**`, plain(description));
      }
    } else if (project.result) {
      blocks.push(plain(project.result));
    }
    blocks.push(
      "**Технологии** · " + project.technologies.map(plain).join(", "),
    );
    if (project.productUrl) blocks.push(link("Продукт", project.productUrl));
  }

  if (profile.technologyGroups?.length) {
    blocks.push(
      "## С чем я работаю",
      profile.technologyGroups
        .map(
          ({ label, items }) =>
            `- **${plain(label)}** — ${items.map(plain).join(", ")}`,
        )
        .join("\n"),
    );
  }

  const { contacts } = profile;
  blocks.push(
    "## Контакты",
    `${plain(contacts.before)} ${link(contacts.link, profile.telegram)}${plain(contacts.after)}`,
    [
      profile.email && plain(profile.email),
      link("GitHub", profile.github),
      link("Резюме", profile.resume),
    ]
      .filter(Boolean)
      .join(" · "),
  );
  return blocks.join("\n\n").replace(/\r\n?/g, "\n").trimEnd() + "\n";
}
