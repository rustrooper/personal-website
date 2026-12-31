import { afterEach, beforeEach, it, expect } from "vitest";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { readPublication } from "../../src/lib/content/publication";
import { checkOutput } from "../../scripts/check-output";
import { fixtures } from "../fixtures/portfolio";

let root: string;
function write(path: string, content = "") {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}
function record(id: string, data: object, body = "") {
  write(
    "src/content/" + id + ".md",
    "---\n" + JSON.stringify(data) + "\n---\n" + body,
  );
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "portfolio-"));
  const { profiles, projects } = fixtures();
  record("profile/profile", {
    ...profiles[0].data,
    telegram: "https://t.me/sample",
    github: "https://github.com/sample",
    resume: "https://company.com/resume",
    seo: { ...profiles[0].data.seo, image: "/projects/cover.svg" },
  });
  for (const entry of projects)
    record(
      "projects/" + entry.data.slug,
      { ...entry.data, productUrl: undefined },
      entry.body,
    );
  record(
    "projects/hidden",
    {
      ...projects[0].data,
      slug: "hidden",
      status: "draft",
      title: "UNPUBLISHED_MARKER",
    },
    "Private",
  );
  cpSync("tests/fixtures/assets", join(root, "src/assets"), {
    recursive: true,
  });
  cpSync(
    "tests/fixtures/assets/projects/route.svg",
    join(root, "src/assets/projects/cover.svg"),
  );
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it("restricts release inputs to approved files", () => {
  const result = readPublication(root);
  expect(result.files.projects).toHaveLength(3);
  expect(JSON.stringify(result)).not.toMatch(/hidden|UNPUBLISHED_MARKER/);
  const output = pathToFileURL(join(root, "dist"));
  for (const name of [
    "index.html",
    "404.html",
    "sitemap-index.xml",
    "sitemap-0.xml",
    "robots.txt",
    "agent/index.html",
    "portfolio.md",
  ])
    write("dist/" + name);
  for (const project of result.portfolio.projects)
    write("dist" + project.href + "index.html", project.body);
  write("dist/_astro/cover.abcd_123.png");
  write("dist/_astro/daniil-simonov-portrait.abcd.webp");
  checkOutput(output, result.portfolio);
  write("dist/portfolio.md", "http://127.0.0.1:4321/preview.html");
  expect(() => checkOutput(output, result.portfolio)).toThrow("dist.content");
  write("dist/portfolio.md");
  write("dist/_astro/private-draft.abcd.svg");
  expect(() => checkOutput(output, result.portfolio)).toThrow("dist.files");
  unlinkSync(join(root, "dist/_astro/private-draft.abcd.svg"));
  write("dist/index.html", "/preview.html#resume");
  expect(() => checkOutput(output, result.portfolio)).toThrow("dist.content");
  write("dist/index.html");
  write("dist/projects/hidden/index.html");
  expect(() => checkOutput(output, result.portfolio)).toThrow("dist.files");
});
it("requires a published profile", () => {
  unlinkSync(join(root, "src/content/profile/profile.md"));
  expect(() => readPublication(root)).toThrow("profile.status");
});
it("reports the missing field without quoting private data", () => {
  record("profile/profile", {
    ...fixtures().profiles[0].data,
    name: "PRIVATE_NAME",
    telegram: undefined,
  });
  expect(() => readPublication(root)).toThrow("profile.md.telegram");
  expect(() => readPublication(root)).not.toThrow(/PRIVATE_NAME/);
});
it("requires every referenced illustration", () => {
  unlinkSync(join(root, "src/assets/projects/approval.svg"));
  expect(() => readPublication(root)).toThrow(
    "internal-portal.md.images.0.src",
  );
});
it("requires three published projects", () => {
  record("projects/tutormate", {
    ...fixtures().projects[2].data,
    status: "draft",
  });
  expect(() => readPublication(root)).toThrow("projects.status");
});
