import type { APIRoute } from "astro";

// https://docs.astro.build/en/guides/integrations-guide/sitemap/#sitemap-link-in-robotstxt
export const GET: APIRoute = ({ site }) => {
  const index = new URL("/sitemap-index.xml", site);
  return new Response(
    "User-agent: *\nAllow: /\n\nSitemap: " + index.href + "\n",
  );
};
