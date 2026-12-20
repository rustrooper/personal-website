import type { ImageMetadata } from "astro";
import { bodySchema, type Profile, type Project } from "./schema.ts";
import { checkResource, projectUrl, type Mode } from "./urls.ts";

type Entry<T> = {
  id: string;
  data: T & { cover?: ImageMetadata; illustrations?: ImageMetadata[] };
  body?: string;
  rendered?: { html: string };
};

export function selectPortfolio(
  profiles: Entry<Profile>[],
  projects: Entry<Project>[],
  mode: Mode,
  root = ".",
) {
  const approved = profiles.filter(
    (entry) => entry.data.status === "published",
  );
  if (approved.length !== 1)
    throw new Error("profile.status: publish exactly one profile.");
  const { status: profileStatus, ...profile } = approved[0].data;
  for (const key of ["telegram", "github", "resume"] as const) {
    checkResource(
      profile[key],
      "profile." + key,
      mode,
      key === "resume" ? "resume" : "link",
      root,
    );
  }
  if (profile.seo.image)
    checkResource(profile.seo.image, "profile.seo.image", mode, "image", root);

  const slugs = new Set<string>();
  const orders = new Set<number>();
  const titles = new Set([profile.seo.title]);
  const descriptions = new Set([profile.seo.description]);
  const published = projects
    .filter((entry) => entry.data.status === "published")
    .map(({ id, data, body, rendered }) => {
      const { status, order, ...project } = data;
      if (slugs.has(project.slug))
        throw new Error(id + ".slug: choose a unique slug.");
      if (orders.has(order))
        throw new Error(id + ".order: choose a unique order.");
      if (titles.has(project.seo.title))
        throw new Error(id + ".seo.title: choose a unique title.");
      if (descriptions.has(project.seo.description))
        throw new Error(id + ".seo.description: choose a unique description.");
      slugs.add(project.slug);
      orders.add(order);
      titles.add(project.seo.title);
      descriptions.add(project.seo.description);
      if (!body || !bodySchema.safeParse(body).success)
        throw new Error(
          id +
            ".body: provide Markdown paragraphs without HTML, embedded URLs or file paths.",
        );
      if (project.productUrl)
        checkResource(
          project.productUrl,
          id + ".productUrl",
          mode,
          "link",
          root,
        );
      if (project.seo.image)
        checkResource(
          project.seo.image,
          id + ".seo.image",
          mode,
          "image",
          root,
        );
      project.images?.forEach((image, index) =>
        checkResource(
          image.src,
          id + ".images." + index + ".src",
          mode,
          "image",
          root,
        ),
      );
      return {
        order,
        project: {
          ...project,
          body,
          html: rendered?.html,
          href: projectUrl(project.slug),
        },
      };
    });
  return {
    profile,
    projects: published
      .sort((a, b) => a.order - b.order)
      .map((entry) => entry.project),
  };
}

export type Portfolio = ReturnType<typeof selectPortfolio>;

// https://docs.astro.build/en/reference/modules/astro-content/#getcollection
export async function getPortfolio() {
  const { getCollection } = await import("astro:content");
  const [profiles, projects] = await Promise.all([
    getCollection("profile"),
    getCollection("projects"),
  ]);
  return selectPortfolio(
    profiles,
    projects,
    process.env.PORTFOLIO_BUILD_MODE === "release" ? "release" : "local",
  );
}
