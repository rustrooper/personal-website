import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { profileSchema, projectSchema } from "./lib/content/schema";

const root =
  process.env.PORTFOLIO_BUILD_MODE === "release"
    ? "./src/content"
    : "./tests/fixtures/content";

// Keep file identity separate from slug so duplicate public URLs can be diagnosed.
// https://docs.astro.build/en/reference/content-loader-reference/#glob-loader
function markdown(name: string) {
  return glob({
    base: root + "/" + name,
    pattern: "*.md",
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
