import { readdirSync, readFileSync } from "node:fs";
import { join, relative as relativePath, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Portfolio } from "../src/lib/content/portfolio.ts";

export function checkOutput(dir: URL, portfolio: Portfolio) {
  const paths = new Set([
    "index.html",
    "404.html",
    "sitemap-index.xml",
    "sitemap-0.xml",
    "robots.txt",
  ]);
  for (const project of portfolio.projects)
    paths.add(project.href.slice(1) + "index.html");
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
    if (
      !relative.isFile() ||
      (!paths.delete(path) &&
        !/^_astro\/[\w.-]+\.(css|js|png|jpe?g|avif|webp|svg)$/.test(path))
    ) {
      throw new Error("dist.files: remove unapproved files from the build.");
    }
    if (
      /\.(html|xml|js|css|txt)$/.test(path) &&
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
