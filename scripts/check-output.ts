import { readdirSync, readFileSync } from "node:fs";
import { join, parse, relative as relativePath, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Portfolio } from "../src/lib/content/portfolio.ts";

export function checkOutput(dir: URL, portfolio: Portfolio) {
  const paths = new Set([
    "index.html",
    "404.html",
    "sitemap-index.xml",
    "sitemap-0.xml",
    "robots.txt",
    "agent/index.html",
    "portfolio.md",
  ]);
  // The portrait is a static layout asset approved for the homepage.
  // Astro may emit both the original SVG and an optimised variant.
  const imageNames = new Set<string>(["daniil-simonov-portrait"]);
  const allowImage = (src?: string) => {
    if (src) imageNames.add(parse(src).name);
  };
  allowImage(portfolio.profile.seo.image);
  for (const project of portfolio.projects) {
    paths.add(project.href.slice(1) + "index.html");
    allowImage(project.seo.image);
    project.images?.forEach((image) => allowImage(image.src));
  }
  if (portfolio.profile.resume.startsWith("/"))
    paths.add(portfolio.profile.resume.slice(1));
  for (const relative of readdirSync(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (relative.isDirectory()) continue;
    const filename = join(relative.parentPath, relative.name);
    const path = relativePath(fileURLToPath(dir), filename)
      .split(sep)
      .join("/");
    const image =
      /^_astro\/([a-z0-9-]+)\.[\w-]+\.(?:png|jpe?g|avif|webp|svg)$/i.exec(path);
    if (
      !relative.isFile() ||
      (!paths.delete(path) &&
        !/^_astro\/[\w.-]+\.(css|js)$/.test(path) &&
        !(image && imageNames.has(image[1])))
    ) {
      throw new Error("dist.files: remove unapproved files from the build.");
    }
    if (
      /\.(html|xml|js|css|txt|md)$/.test(path) &&
      /(?:127\.0\.0\.1|localhost|preview\.html|tests\/fixtures|\.test\/|\.invalid\/|\.example\/|["']status["']:\s*["'](?:draft|published))/i.test(
        readFileSync(filename, "utf8"),
      )
    ) {
      throw new Error("dist.content: remove test URLs or editorial fields.");
    }
  }
  if (paths.size)
    throw new Error("dist.routes: generate all approved pages and assets.");
}
