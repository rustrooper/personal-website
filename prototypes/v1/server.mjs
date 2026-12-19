// PROTOTYPE · три независимых представления портфолио, только для localhost.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { profile, projects } from "./content.mjs";
import { portfolioMarkdown, highlight, previewResume } from "./document.mjs";
import { switcher, variants } from "./switcher.mjs";
import { compare } from "./compare.mjs";

const host = "127.0.0.1";
const port = 4321;
const origin = `http://${host}:${port}`;
const markdown = portfolioMarkdown(origin);
const styles = "text/css";
const files = new Map([
  ["/route.svg", "image/svg+xml"],
  ["/palette.js", "text/javascript"],
  ["/palette.css", styles],
  ["/switcher.css", styles],
  ["/switcher.js", "text/javascript"],
]);
for (const key of variants.keys()) {
  files.set(`/${key.toLowerCase()}/client.js`, "text/javascript");
  files.set(`/${key.toLowerCase()}/style.css`, styles);
}

const casePath = (slug) => `/projects/${slug}/`;
const matchCase = (path) => projects.find(({ slug }) => casePath(slug) === path);

async function screen({ pathname, searchParams }) {
  const key = searchParams.get("variant")?.toUpperCase();
  const variant = variants.has(key) ? key : "A";
  const folder = variant.toLowerCase();
  const panel = ["hide", "off"].includes(searchParams.get("panel")) ? searchParams.get("panel") : "";
  const query = `?variant=${variant}${panel ? "&amp;panel=" + panel : ""}`;
  const from = searchParams.get("from");
  const source = matchCase(from) ? from : "/";
  const current = matchCase(pathname);
  const links = {
    home: "/" + query,
    agent: "/agent/" + query + (current ? "&amp;from=" + pathname : ""),
    projects: "/" + query + "#projects",
    resume: "/resume/" + query + (current ? "&amp;from=" + pathname : ""),
    back: source + query,
    file: "/portfolio.md",
  };
  if (pathname === "/resume/") return previewResume(links.back);
  const page = current ? "case" : pathname === "/agent/" ? "agent" : "home";
  const list = projects.map((project) => {
    const { slug, title, paragraphs, productUrl } = project;
    const body = [...paragraphs];
    if (productUrl) body[0] = body[0].replace(title, `<a href="${productUrl}">${title}</a>`);
    return { ...project, href: casePath(slug) + query, body };
  });
  const file = new URL(`./${folder}/view.mjs`, import.meta.url);
  file.searchParams.set("version", (await stat(file)).mtimeMs);
  const { render } = await import(file);
  const view = render({
    page, profile, projects: list, project: list.find((p) => p.slug === current?.slug),
    links, markdown, code: highlight(markdown),
  });
  const title = page === "home" ? `${profile.name} — ${profile.positioning}`
    : `${current?.title ?? "Agent Mode"} — ${profile.name}`;
  return `<!doctype html>
<html lang="ru" data-variant="${variant}" data-panel="${panel}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex">
  <title>${title}</title>
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="/${folder}/style.css">
  <link rel="stylesheet" href="/palette.css">
  <link rel="stylesheet" href="/switcher.css">
  <script>document.documentElement.classList.add("js")</script>
  <script type="module" src="/${folder}/client.js"></script>
  <script type="module" src="/switcher.js"></script>
</head>
<body>
  <div id="preview" tabindex="-1">${view}</div>
  ${switcher(variant)}
</body>
</html>`;
}

if (process.env.NODE_ENV === "production") throw new Error("Прототип доступен только локально");

createServer(async (req, res) => {
  function send(data, type = "text/html", status = 200) {
    res.writeHead(status, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "same-origin",
    });
    res.end(data);
  }
  if (req.headers.host !== `${host}:${port}`) return send("Только локальный просмотр", "text/plain", 403);
  try {
    const url = new URL(req.url, origin);
    const path = url.pathname;
    if (path === "/compare/") return send(compare(url.searchParams));
    if (/^\/shots\/[ABC]-(375|768|1440)-(home|case|agent)-(top|end|palette|menu)\.webp$/.test(path)) {
      return send(await readFile(new URL("." + path, import.meta.url)), "image/webp");
    }
    if (files.has(path)) {
      return send(await readFile(new URL("." + path, import.meta.url)), files.get(path));
    }
    if (path === "/portfolio.md") return send(markdown, "text/markdown");
    if (path === "/favicon.ico") return send("", "image/x-icon", 204);
    if (["/", "/agent/", "/resume/"].includes(path) || matchCase(path)) {
      return send(await screen(url));
    }
    send('Страница не найдена. <a href="/#projects">К проектам</a>', "text/html", 404);
  } catch (error) {
    console.error(error);
    send("Не удалось открыть прототип", "text/plain", 500);
  }
}).listen(port, host, () => console.log(`Прототип → ${origin}/?variant=A`));
