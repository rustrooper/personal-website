import { statSync } from "node:fs";
import { isReleaseHostname } from "../site-url.ts";

export type Mode = "local" | "release";
export const projectImagePath =
  /^\/projects\/[a-z0-9-]+\.(png|jpe?g|webp|avif|svg)$/i;

export function projectUrl(slug: string) {
  return "/projects/" + slug + "/";
}

export function checkResource(
  value: string,
  field: string,
  mode: Mode,
  kind: "image" | "resume" | "link",
  projectRoot = ".",
) {
  const url = URL.parse(value);
  if (
    kind !== "image" &&
    url?.protocol === "https:" &&
    value.startsWith("https://") &&
    !url.username &&
    !url.password &&
    isReleaseHostname(url.hostname)
  )
    return;

  const path = value.split("#")[0];
  const example =
    mode === "local" &&
    kind !== "image" &&
    /^\/preview\.html#(telegram|github|calendar|resume)$/.test(value);
  const image = kind === "image" && projectImagePath.test(value);
  const pdf = kind === "resume" && /^\/(?:[\w-]+\/)*[\w-]+\.pdf$/i.test(value);
  if (!(example || image || pdf)) {
    throw new Error(
      field +
        ": specify a valid " +
        (kind === "image"
          ? "local image"
          : "HTTPS link or permitted local resource") +
        ".",
    );
  }

  const root = mode === "local" ? "tests/fixtures/" : "";
  const directory = image
    ? mode === "local"
      ? "assets"
      : "src/assets"
    : "public";
  if (
    !statSync(projectRoot + "/" + root + directory + path, {
      throwIfNoEntry: false,
    })?.isFile()
  ) {
    throw new Error(field + ": add the referenced file or correct the path.");
  }
}
