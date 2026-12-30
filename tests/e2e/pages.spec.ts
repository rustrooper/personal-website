import { expect, test } from "@playwright/test";
import { createAxeBuilder } from "./axe.ts";
import { fixtures } from "../fixtures/portfolio.ts";
import { selectPortfolio } from "../../src/lib/content/portfolio.ts";
import { readPublication } from "../../src/lib/content/publication.ts";

test.describe("static portfolio", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  test("project IDs agree across pages and internal links have destinations", async ({
    page,
    baseURL,
    request,
  }, info) => {
    const origin = new URL(baseURL!).origin;
    const externalRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).origin !== origin) externalRequests.push(r.url());
    });
    await page.goto("/");
    const local = info.config.metadata.local ? fixtures() : null;
    const { profile, projects: expectedProjects } = local
      ? selectPortfolio(local.profiles, local.projects, "local")
      : readPublication().portfolio;
    const ids = await page
      .locator("main > section")
      .evaluateAll((sections) => sections.map(({ id }) => id));
    expect(ids).toEqual(
      profile.technologyGroups?.length
        ? ["intro", "projects", "technologies", "contacts"]
        : ["intro", "projects", "contacts"],
    );
    const envelope = page.locator("#contacts summary");
    if (profile.email) {
      const email = page.locator("#contacts .email");
      await expect(email).toBeHidden();
      await envelope.press("Space");
      await expect(email.getByRole("link")).toHaveText(profile.email);
      await expect(email.locator("button")).toBeHidden();
      await envelope.press("Enter");
      await expect(email).toBeHidden();
    } else {
      await expect(envelope).toHaveCount(0);
    }
    const links = page.locator("#projects a");
    const projects = await links.evaluateAll((nodes) =>
      nodes.map((node) => ({
        id: node.id,
        slug: node.getAttribute("data-project"),
        path: node.getAttribute("href")!,
        title: node.querySelector("[data-title]")?.textContent?.trim(),
      })),
    );
    expect(projects.length).toBeGreaterThanOrEqual(3);
    const targets = new Set<string>();
    for (const path of [
      "/",
      ...projects.map((project) => project.path),
      "/missing/",
    ]) {
      const response = await page.goto(path);
      expect(path === "/missing/" ? [404] : [200, 304]).toContain(
        response?.status(),
      );
      await expect(page.getByRole("navigation")).toHaveAccessibleName(
        "Основная навигация",
      );
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("button:visible")).toHaveCount(0);
      const tokens = await page.evaluate(() => {
        const styles = getComputedStyle(document.documentElement);
        return [
          "--paper",
          "--ink",
          "--muted",
          "--accent",
          "--line",
          "--focus",
        ].map((key) => styles.getPropertyValue(key).trim());
      });
      expect(tokens.every(Boolean)).toBe(true);
      const project = projects.find((item) => item.path === path);
      if (project) {
        expect(project.id).toBe("project-" + project.slug);
        await expect(page.locator("h1")).toHaveAttribute(
          "data-title",
          project.slug!,
        );
        const expected = expectedProjects.find((item) => item.href === path);
        expect(expected).toBeDefined();
        expect(project.title).toBe(expected!.shortTitle ?? expected!.title);
        await expect(page.locator("h1")).toHaveText(expected!.title);
      }
      const anchors = await page
        .locator("a")
        .evaluateAll((nodes) => nodes.map((a) => a.getAttribute("href")));
      for (const href of anchors) {
        expect(href).toBeTruthy();
        expect(href).not.toBe("#");
        const url = new URL(href!, page.url());
        if (url.protocol === "mailto:") {
          expect(path).toBe("/");
          expect(profile.email).toBeTruthy();
          expect(href).toBe("mailto:" + profile.email);
        } else if (url.origin !== origin) expect(url.protocol).toBe("https:");
        else if (href!.startsWith("#"))
          await expect(page.locator(href!)).toHaveCount(1);
        else targets.add(url.pathname + url.hash);
      }
    }
    for (const target of targets) {
      if (target.endsWith(".pdf"))
        expect((await request.get(target)).ok()).toBe(true);
      else {
        const response = await page.goto(target);
        if (response) expect([200, 304]).toContain(response.status());
        else expect(page.url()).toBe(new URL(target, origin).href);
        const hash = new URL(page.url()).hash;
        if (hash) await expect(page.locator(hash)).toBeVisible();
      }
    }
    expect(externalRequests).toEqual([]);
  });
});

test("successful navigation has no failed resources, client errors or external requests", async ({
  page,
  baseURL,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("requestfailed", (request) =>
    failures.push(request.url() + " " + request.failure()?.errorText),
  );
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin)
      failures.push(request.url());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(response.url());
  });
  await page.goto("/");
  const links = page.locator("#projects a");
  for (const link of await links.all()) {
    await link.click();
    await expect(page.locator("article h1")).toBeVisible();
    for (const image of await page.locator("article img").all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((img: HTMLImageElement) => img.decode());
    }
    await page.getByRole("link", { name: "К проектам" }).click();
    await expect(link).toBeFocused();
  }
  expect(failures).toEqual([]);
});

test("@a11y Tab follows every visible action with a focus indicator", async ({
  page,
}) => {
  for (const path of ["/", "/projects/tutormate/", "/missing/"]) {
    await page.goto(path);
    for (const action of await page
      .locator("a:visible,button:visible,summary:visible")
      .all()) {
      await page.keyboard.press("Tab");
      await expect(action).toBeFocused();
      const indicator = (await action.evaluate((el) =>
        el.matches(".actions a"),
      ))
        ? action.locator(".action-label")
        : action;
      await expect(indicator).toHaveCSS("outline-style", "solid");
      await expect(action).toBeInViewport();
    }
  }
});

test("@a11y case studies and 404 in the dark system scheme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  const paths = await page
    .locator("#projects a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
  for (const path of [...paths, "/missing/"]) {
    await page.goto(path);
    const results = await createAxeBuilder(page).analyze();
    expect(results.violations, path).toEqual([]);
  }
});
