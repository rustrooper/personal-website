import type { APIRoute } from "astro";
import { getPortfolio } from "../lib/content/portfolio";
import { renderPortfolioMarkdown } from "../lib/agent/markdown";
import { LOCAL_SITE_URL } from "../lib/site-url";

// https://docs.astro.build/en/guides/endpoints/#static-file-endpoints
// The static host must also configure these response headers (SEO02, REL01).
export const GET: APIRoute = async ({ site }) =>
  new Response(
    renderPortfolioMarkdown(await getPortfolio(), site ?? LOCAL_SITE_URL),
    {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "X-Robots-Tag": "noindex",
      },
    },
  );
