import { describe, expect, it } from "vitest";
import {
  LOCAL_SITE_URL,
  requireReleaseSiteUrl,
} from "../../src/lib/site-url.ts";

describe("requireReleaseSiteUrl", () => {
  it.each([
    ["https://portfolio.company.com", "https://portfolio.company.com/"],
    ["https://Portfolio.Company.com/", "https://portfolio.company.com/"],
    ["https://портфолио.рф/", "https://xn--h1afiacbiqs.xn--p1ai/"],
  ])("normalizes %s", (input, expected) => {
    expect(requireReleaseSiteUrl(input)).toBe(expected);
  });

  it.each([
    undefined,
    "",
    "/",
    "http://portfolio.company.com/",
    LOCAL_SITE_URL,
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://localhost/",
    "https://portfolio.localhost/",
    "https://portfolio.test/",
    "https://portfolio.example.com/",
    "https://portfolio.company.com/projects/",
    "https://portfolio.company.com/?draft=true",
    "https://portfolio.company.com/#projects",
    "https://user:password@portfolio.company.com/",
    "https://portfolio.company.com:4321/",
    "https://-portfolio.company.com/",
  ])("rejects %s", (input) => {
    expect(() => requireReleaseSiteUrl(input)).toThrow("SITE_URL");
  });
});
