import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { profileSchema, projectSchema } from "./lib/content/schema";
import { readPublication } from "./lib/content/publication";

const root =
  process.env.PORTFOLIO_BUILD_MODE === "release"
    ? "./src/content"
    : "./tests/fixtures/content";

// Keep file identity separate from slug so duplicate public URLs can be diagnosed.
// https://docs.astro.build/en/reference/content-loader-reference/#glob-loader
const sources =
  process.env.PORTFOLIO_BUILD_MODE === "release"
    ? readPublication().files
    : undefined;
function markdown(name: "profile" | "projects") {
  return glob({
    base: root + "/" + name,
    pattern: sources?.[name] ?? "*.md",
    generateId: ({ entry }) => entry,
    retainBody: true,
  });
}

export const collections = {
  profile: defineCollection({
    loader: markdown("profile"),
    schema: profileSchema,
  }),
  projects: defineCollection({
    loader: markdown("projects"),
    schema: projectSchema,
  }),
};
