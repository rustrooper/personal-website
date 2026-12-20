import { expect, it } from "vitest";
import {
  profileSchema,
  projectSchema,
  bodySchema,
} from "../../src/lib/content/schema";
import { fixtures } from "../fixtures/portfolio";

const { profiles, projects } = fixtures();
const project = projects[0].data;

it("loads one profile and three projects and keeps Markdown intact", () => {
  expect(profiles).toHaveLength(1);
  expect(projects).toHaveLength(3);
  for (const entry of projects)
    expect(bodySchema.parse(entry.body)).toBe(entry.body);
  expect(bodySchema.parse("**Вклад**\n\nТекст.\n")).toBe(
    "**Вклад**\n\nТекст.\n",
  );
});

it("defaults to draft and allows absent optional fields", () => {
  const parsed = projectSchema.parse({
    ...project,
    status: undefined,
    images: undefined,
    productUrl: undefined,
  });
  expect(parsed.status).toBe("draft");
  expect(
    profileSchema.parse({ ...profiles[0].data, status: undefined }).status,
  ).toBe("draft");
});

it.each([
  { title: " " },
  { order: 0 },
  { slug: "two--words" },
  { slug: "Upper" },
  { technologies: [] },
  { technologies: ["JS", " js "] },
  { images: [{ src: "/image.png", alt: " " }] },
  { result: "<i>text</i>" },
  { status: "ready" },
])("rejects invalid project fields %o", (fields) => {
  expect(projectSchema.safeParse({ ...project, ...fields }).success).toBe(
    false,
  );
});
it.each([
  " ",
  "<!-- note -->",
  "<script>alert(1)</script>",
  "C:\\work",
  "[link](file:///x)",
  "/Users/private/file",
])("rejects unsafe or missing body %s", (value) => {
  expect(bodySchema.safeParse(value).success).toBe(false);
});
