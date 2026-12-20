import type { ImageMetadata } from "astro";

// https://docs.astro.build/en/recipes/dynamically-importing-images/
// Only resolve references validated by getPortfolio().
const files = import.meta.glob<{ default: ImageMetadata }>([
  "/src/assets/projects/*.{png,jpg,jpeg,webp,avif,svg}",
  "/tests/fixtures/assets/projects/*.{png,jpg,jpeg,webp,avif,svg}",
]);

export async function portfolioImage(path: string) {
  const root =
    process.env.PORTFOLIO_BUILD_MODE === "release"
      ? "/src/assets"
      : "/tests/fixtures/assets";
  const load = files[root + path];
  if (!load)
    throw new Error("images.src: use a supported local project image.");
  return (await load()).default;
}
