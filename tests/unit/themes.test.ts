import { expect, test } from "vitest";
import { palettes, parsePalette } from "../../src/lib/themes.ts";

test("the eight palette keys and names follow the sample order", () => {
  expect(palettes.map(({ id }) => id)).toEqual([
    "default",
    "sepia",
    "cobalt",
    "garnet",
    "forest",
    "terracotta",
    "honey",
    "graphite",
  ]);
  palettes.forEach(({ id, name }, index) => {
    expect(name).toBe(index ? "Палитра " + (index + 1) : "Базовая");
    expect(parsePalette(id)).toBe(id);
  });
});

test.each([
  undefined,
  null,
  "",
  "1",
  "Cobalt",
  "sepia ",
  "unknown",
  "__proto__",
])("uses default for %s", (value) =>
  expect(parsePalette(value)).toBe("default"),
);
