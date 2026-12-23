import { expect, it } from "vitest";
import {
  profileSchema,
  projectSchema,
  bodySchema,
} from "../../src/lib/content/schema";
import { fixtures } from "../fixtures/portfolio";

const { profiles, projects } = fixtures();
const profile = profiles[0].data;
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

it("preserves the local technology groups and their order", () => {
  expect(profile.technologyGroups).toEqual([
    { label: "Языки", items: ["JavaScript", "TypeScript"] },
    { label: "Интерфейсы", items: ["React", "HTML", "CSS", "Emotion"] },
    { label: "Данные", items: ["Redux Toolkit", "RTK Query"] },
    { label: "Формы", items: ["React Hook Form"] },
    { label: "Тестирование", items: ["Vitest", "Playwright"] },
    { label: "Инструменты", items: ["Git", "Vite", "Figma"] },
  ]);
});

it("allows absent and empty technology groups and trims valid text", () => {
  const { technologyGroups, ...withoutGroups } = profile;
  expect(profileSchema.parse(withoutGroups).technologyGroups).toBeUndefined();
  expect(
    profileSchema.parse({ ...profile, technologyGroups: [] }).technologyGroups,
  ).toEqual([]);
  expect(
    profileSchema.parse({
      ...profile,
      technologyGroups: [
        { label: " B ", items: [" TS ", "JS"] },
        { label: " A ", items: ["TS"] },
      ],
    }).technologyGroups,
  ).toEqual([
    { label: "B", items: ["TS", "JS"] },
    { label: "A", items: ["TS"] },
  ]);
});

it.each(
  [
    null,
    {},
    [{ label: " ", items: ["TS"] }],
    [{ label: "<b>Языки</b>", items: ["TS"] }],
    [{ label: "Языки", items: [] }],
    [{ label: "Языки", items: [" "] }],
    [{ label: "Языки", items: ["<script>"] }],
    [{ label: "Языки", items: [7] }],
    [{ label: "Языки" }],
    [{ label: "Языки", items: ["TS"], extra: true }],
    [{ label: "Языки", items: ["TS", " ts "] }],
    [
      { label: "Языки", items: ["TS"] },
      { label: " языки ", items: ["JS"] },
    ],
  ].map((technologyGroups) => ({ technologyGroups })),
)("rejects invalid technology groups %o", ({ technologyGroups }) => {
  expect(
    profileSchema.safeParse({ ...profile, technologyGroups }).success,
  ).toBe(false);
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
