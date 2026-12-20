export const palettes = [
  { id: "default", name: "Базовая" },
  { id: "sepia", name: "Палитра 2" },
  { id: "cobalt", name: "Палитра 3" },
  { id: "garnet", name: "Палитра 4" },
  { id: "forest", name: "Палитра 5" },
  { id: "terracotta", name: "Палитра 6" },
  { id: "honey", name: "Палитра 7" },
  { id: "graphite", name: "Палитра 8" },
] as const;

export const paletteKey = "portfolio.palette";

export function parsePalette(value: string | null | undefined) {
  return palettes.find(({ id }) => id === value)?.id ?? "default";
}
