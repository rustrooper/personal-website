import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";

const mode = process.argv[2];
if (mode !== "local" && mode !== "release") {
  throw new Error("Build mode must be local or release.");
}

// Validate file conventions before Astro reads the release collections.
if (mode === "release") await import("./lint-content.ts");

// Invoke the documented Astro CLI via the package manager on Windows and POSIX.
const result = spawnSync("pnpm exec astro build", {
  shell: true,
  stdio: "inherit",
  env: { ...process.env, PORTFOLIO_BUILD_MODE: mode },
});

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const output = mode === "local" ? "dist-local" : "dist";
if (!statSync(new URL(`../${output}/index.html`, import.meta.url)).isFile()) {
  throw new Error(`Missing ${output}/index.html.`);
}
console.log(`Verified ${output}/index.html.`);
