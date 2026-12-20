import { readdir, readFile } from "node:fs/promises";

const contentRoot = new URL("../src/content/", import.meta.url);
const projectFilename = /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

for (const collection of ["profile", "projects"]) {
  const directory = new URL(`${collection}/`, contentRoot);
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isFile() && entry.name === ".gitkeep") continue;

    const path = `src/content/${collection}/${entry.name}`;
    const validName =
      collection === "profile"
        ? entry.name === "profile.md"
        : projectFilename.test(entry.name);

    if (!entry.isFile() || !validName) {
      throw new Error(
        `${path}: expected a Markdown file with the collection's naming convention.`,
      );
    }

    try {
      const bytes = await readFile(new URL(entry.name, directory));
      if (!new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim()) {
        throw new Error("Empty Markdown file.");
      }
    } catch (error) {
      throw new Error(`${path}: expected a non-empty UTF-8 Markdown file.`, {
        cause: error,
      });
    }
  }
}

console.log("Content file conventions passed.");
