import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { projectImagePath } from "./lib/content/urls";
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

// Resolve only referenced files. Importing an entire directory can emit
// unpublished SVGs, including those never used in a rendered page.
// https://docs.astro.build/en/reference/modules/astro-content/#schemacontext
function assetPath(path: string) {
  if (!projectImagePath.test(path))
    throw new Error("images.src: use a local project image.");
  return "../../assets" + path;
}

export const collections = {
  profile: defineCollection({
    loader: markdown("profile"),
    schema: ({ image }) =>
      profileSchema.transform((data) => ({
        ...data,
        cover: data.seo.image
          ? image().parse(assetPath(data.seo.image))
          : undefined,
      })),
  }),
  projects: defineCollection({
    loader: markdown("projects"),
    schema: ({ image }) =>
      projectSchema.transform((data) => ({
        ...data,
        cover: data.seo.image
          ? image().parse(assetPath(data.seo.image))
          : undefined,
        illustrations: data.images?.map(({ src }) =>
          image().parse(assetPath(src)),
        ),
      })),
  }),
};
