// https://docs.astro.build/en/editor-setup/#prettier
export default {
  plugins: ["prettier-plugin-astro"],
  overrides: [{ files: "*.astro", options: { parser: "astro" } }],
  tabWidth: 2,
  endOfLine: "lf",
};
