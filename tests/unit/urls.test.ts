import { expect, it } from "vitest";
import { checkResource, projectUrl } from "../../src/lib/content/urls";

it("derives project paths and resolves approved resource types", () => {
  expect(projectUrl("internal-portal")).toBe("/projects/internal-portal/");
  checkResource("https://company.com/resume", "resume", "release", "resume");
  checkResource("/preview.html#resume", "resume", "local", "resume");
  checkResource("/projects/route.svg", "src", "local", "image");
});

it.each([
  "http://company.com",
  "//company.com",
  "https://127.0.0.1",
  "https://example.com",
  "/preview.html#github",
  "https://user:pass@company.com",
  "javascript:void(0)",
])("blocks %s", (value) => {
  expect(() => checkResource(value, "github", "release", "link")).toThrow(
    "github",
  );
});
it("blocks missing files and parent paths", () => {
  expect(() =>
    checkResource("/resume-missing.pdf", "resume", "release", "resume"),
  ).toThrow("add");
  expect(() =>
    checkResource("/../private.pdf", "resume", "release", "resume"),
  ).toThrow("valid");
  expect(() =>
    checkResource("/projects/missing.png", "src", "local", "image"),
  ).toThrow("add");
});
