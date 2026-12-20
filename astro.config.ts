import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { LOCAL_SITE_URL, requireReleaseSiteUrl } from "./src/lib/site-url.ts";
import { readPublication } from "./src/lib/content/publication.ts";
import { checkOutput } from "./scripts/check-output.ts";

const localBuild = process.env.PORTFOLIO_BUILD_MODE === "local";
let release: ReturnType<typeof readPublication> | undefined;

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: LOCAL_SITE_URL,
  publicDir:
    process.env.PORTFOLIO_BUILD_MODE === "release"
      ? "./public"
      : "./tests/fixtures/public",
  output: "static",
  outDir: localBuild ? "./dist-local" : "./dist",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  compressHTML: true,
  integrations: [
    {
      name: "portfolio-build",
      // https://docs.astro.build/en/reference/integrations-reference/#astroconfigsetup
      hooks: {
        "astro:config:setup": ({ command, config, updateConfig }) => {
          if (command !== "build") return;

          if (localBuild) {
            if (
              config.outDir.href !== new URL("dist-local/", config.root).href
            ) {
              throw new Error("Local builds must write to dist-local/.");
            }
            updateConfig({ site: LOCAL_SITE_URL });
            return;
          }

          updateConfig({ site: requireReleaseSiteUrl(process.env.SITE_URL) });
          if (
            process.env.PORTFOLIO_BUILD_MODE !== "release" ||
            config.outDir.href !== new URL("dist/", config.root).href
          )
            throw new Error(
              "Use pnpm run build to prepare the release in dist/.",
            );
          release = readPublication();
        },
      },
    },
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page);
        return pathname === "/" || /^\/projects\/[a-z0-9-]+\/$/.test(pathname);
      },
    }),
    {
      name: "portfolio-output",
      // https://docs.astro.build/en/reference/integrations-reference/#astrobuilddone
      hooks: {
        "astro:build:done": ({ dir }) => {
          if (release) checkOutput(dir, release.portfolio);
        },
      },
    },
  ],
  // https://tailwindcss.com/docs/installation/framework-guides/astro
  vite: {
    plugins: [tailwindcss()],
  },
});
