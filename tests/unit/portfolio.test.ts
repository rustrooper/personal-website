import { it, expect } from "vitest";
import { selectPortfolio } from "../../src/lib/content/portfolio";
import { fixtures } from "../fixtures/portfolio";

it("orders approved entries without mutating sources or exposing editorial fields", () => {
  const { profiles, projects } = fixtures();
  projects[0].data.order = 5;
  const draft = structuredClone(projects[1]);
  draft.data.status = "draft";
  draft.data.result = "DRAFT_ONLY";
  const result = selectPortfolio(profiles, [...projects, draft], "local");
  expect(result.projects.map((p) => p.href)).toEqual([
    "/projects/reagents/",
    "/projects/tutormate/",
    "/projects/internal-portal/",
  ]);
  expect(result.projects[2].body).toBe(projects[0].body);
  expect(JSON.stringify(result)).not.toMatch(/DRAFT_ONLY|"order"|"status"/);
  expect(projects[0].data.status).toBe("published");
});

it.each(["order", "slug"] as const)("rejects duplicate %s", (key) => {
  const { profiles, projects } = fixtures();
  Object.assign(projects[1].data, { [key]: projects[0].data[key] });
  expect(() => selectPortfolio(profiles, projects, "local")).toThrow(key);
});
it.each(["title", "description"] as const)(
  "rejects duplicate seo.%s",
  (key) => {
    const { profiles, projects } = fixtures();
    projects[1].data.seo[key] = profiles[0].data.seo[key];
    expect(() => selectPortfolio(profiles, projects, "local")).toThrow(
      "seo." + key,
    );
  },
);
it("requires a single published profile and checks body and resource fields", () => {
  const { profiles, projects } = fixtures();
  expect(() =>
    selectPortfolio([...profiles, ...profiles], projects, "local"),
  ).toThrow("profile.status");
  const localProfile = structuredClone(profiles);
  localProfile[0].data.telegram = "/preview.html#telegram";
  expect(() => selectPortfolio(localProfile, projects, "release")).toThrow(
    "telegram",
  );
  projects[1].data.productUrl = "http://bad.test";
  expect(() => selectPortfolio(profiles, projects, "local")).toThrow(
    "productUrl",
  );
  projects[0].body = "<div>Draft</div>";
  expect(() => selectPortfolio(profiles, projects, "local")).toThrow("body");
});
