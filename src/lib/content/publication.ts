import { readFileSync, readdirSync } from "node:fs";
import { parseFrontmatter } from "astro/markdown";
import type { z } from "astro/zod";
import { profileSchema, projectSchema } from "./schema.ts";
import { selectPortfolio } from "./portfolio.ts";

function readRecords<T>(directory: string, schema: z.ZodType<T>) {
  return readdirSync(directory)
    .filter((id) => id.endsWith(".md"))
    .map((id) => {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(id))
        throw new Error(directory + ": use kebab-case Markdown filenames.");
      let record;
      try {
        // Astro 7.5.2 exports this parser from astro/markdown (dist/markdown/index.d.ts).
        record = parseFrontmatter(readFileSync(directory + "/" + id, "utf8"));
      } catch {
        throw new Error(id + ".frontmatter: correct the Markdown frontmatter.");
      }
      const result = schema.safeParse(record.frontmatter);
      if (!result.success) {
        const field = result.error.issues[0].path.join(".") || "frontmatter";
        throw new Error(
          id +
            "." +
            field +
            ": correct the field according to SPEC-content.md C02.",
        );
      }
      return { id, data: result.data, body: record.content };
    });
}

export function readPublication(root = ".") {
  const profiles = readRecords(root + "/src/content/profile", profileSchema);
  const projects = readRecords(root + "/src/content/projects", projectSchema);
  const portfolio = selectPortfolio(profiles, projects, "release", root);
  if (portfolio.projects.length < 3)
    throw new Error("projects.status: publish at least three projects.");
  if (!portfolio.profile.seo.image)
    throw new Error("profile.seo.image: add an approved cover and imageAlt.");
  return {
    portfolio,
    files: {
      profile: profiles
        .filter((entry) => entry.data.status === "published")
        .map((entry) => entry.id),
      projects: projects
        .filter((entry) => entry.data.status === "published")
        .map((entry) => entry.id),
    },
  };
}
