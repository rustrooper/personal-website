export const LOCAL_SITE_URL = "http://127.0.0.1:4321/";

const reservedDomains = [
  "localhost",
  "local",
  "internal",
  "test",
  "invalid",
  "example",
  "example.com",
  "example.net",
  "example.org",
  "home.arpa",
];

export function requireReleaseSiteUrl(value: string | undefined): string {
  const url = URL.parse(value ?? "");

  if (
    !url ||
    url.protocol !== "https:" ||
    url.port ||
    url.href !== `${url.origin}/` ||
    !isReleaseHostname(url.hostname)
  ) {
    throw new Error("SITE_URL must be the root HTTPS URL of a public domain.");
  }

  return url.href;
}

export function isReleaseHostname(hostname: string): boolean {
  const labels = hostname.split(".");
  const domainLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

  return (
    labels.length > 1 &&
    labels.every((label) => domainLabel.test(label)) &&
    !/^\d+$/.test(labels[labels.length - 1]) &&
    !reservedDomains.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
    )
  );
}
