import { readFileSync, readdirSync } from "node:fs";
import { parseFrontmatter } from "astro/markdown";
import { profileSchema, projectSchema } from "../../src/lib/content/schema";

function readEntry(path: string) {
  return parseFrontmatter(
    readFileSync(new URL("./content/" + path, import.meta.url), "utf8"),
  );
}

export function fixtures() {
  const profile = profileSchema.parse(
    readEntry("profile/profile.md").frontmatter,
  );
  const projects = readdirSync(
    new URL("./content/projects/", import.meta.url),
  ).map((id) => {
    const { frontmatter, content } = readEntry("projects/" + id);
    return { id, data: projectSchema.parse(frontmatter), body: content };
  });
  return { profiles: [{ id: "profile.md", data: profile }], projects };
}
