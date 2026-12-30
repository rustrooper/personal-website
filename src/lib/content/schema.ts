import { z } from "astro/zod";

// https://docs.astro.build/en/guides/content-collections/#defining-the-collection-schema
// https://zod.dev/api#zstrictobject
const text = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) =>
      !/<[!/?a-z]|\\|file:\/|(?:^|\s)(?:[a-z]:\/|\/(?:home|Users|mnt|tmp)\/)/i.test(
        value,
      ),
    "Use plain text without HTML, comments or filesystem paths.",
  );
const status = z.enum(["published", "draft"]).default("draft");
const seo = z
  .strictObject({
    title: text,
    description: text,
    image: text.optional(),
    imageAlt: text.optional(),
  })
  .refine(({ image, imageAlt }) => Boolean(image) === Boolean(imageAlt), {
    path: ["imageAlt"],
    message: "Supply both image and imageAlt.",
  });

export const profileSchema = z.strictObject({
  status,
  name: text,
  initials: text,
  role: text,
  positioning: text,
  city: text,
  intro: text,
  technologyGroups: z
    .array(
      z.strictObject({
        label: text,
        items: z
          .array(text)
          .min(1)
          .refine(
            (items) =>
              new Set(items.map((item) => item.toLowerCase())).size ===
              items.length,
            "List each technology once per group.",
          ),
      }),
    )
    .refine(
      (groups) =>
        new Set(groups.map(({ label }) => label.toLowerCase())).size ===
        groups.length,
      "List each technology group once.",
    )
    .optional(),
  closing: z.strictObject({
    prefix: text,
    words: z.array(text).min(1),
    ending: text,
  }),
  contacts: z.strictObject({ before: text, link: text, after: text }),
  telegram: text,
  email: z.email().optional(),
  github: text,
  resume: text,
  seo,
});

export const projectSchema = z
  .strictObject({
    status,
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    order: z.int().positive(),
    title: text,
    shortTitle: text.optional(),
    summary: text,
    metrics: z
      .array(z.strictObject({ label: text, value: text }))
      .min(1)
      .optional(),
    result: text.optional(),
    features: z
      .array(z.strictObject({ title: text, description: text }))
      .min(1)
      .optional(),
    technologies: z
      .array(text)
      .min(1)
      .refine(
        (items) =>
          new Set(items.map((item) => item.toLowerCase())).size ===
          items.length,
        "List each technology once.",
      ),
    productUrl: text.optional(),
    images: z
      .array(z.strictObject({ src: text, alt: text, caption: text.optional() }))
      .optional(),
    seo,
  })
  .refine(({ result, features }) => Boolean(result) !== Boolean(features), {
    path: ["result"],
    message: "Provide either a single result or a list of features.",
  });

// Links and images belong in the validated fields. Keep the original Markdown for export.
export const bodySchema = z
  .string()
  .refine(
    (value) =>
      text.safeParse(value).success &&
      !/\]\s*(?:\(|\[|:)|^ {0,3}#|^\s*=+\s*$|(?:^|\s)(?:\/|\.\.\/)\S/im.test(
        value,
      ),
    "Use Markdown paragraphs without HTML, paths, headings or embedded links.",
  );

export type Profile = z.infer<typeof profileSchema>;
export type Project = z.infer<typeof projectSchema>;
