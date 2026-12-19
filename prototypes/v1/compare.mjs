import { variants } from "./switcher.mjs";

const sizes = { 375: 812, 768: 1024, 1440: 900 };
const pages = { home: "Главная", case: "Кейс", agent: "Agent Mode" };
const paths = { home: "/", case: "/projects/internal-portal/", agent: "/agent/" };
const frames = { top: "Начало", end: "Конец", menu: "Меню", palette: "Палитра" };

export function compare(params) {
  const page = Object.hasOwn(pages, params.get("page")) ? params.get("page") : "home";
  const size = Object.hasOwn(sizes, params.get("size")) ? params.get("size") : "1440";
  const selected = params.get("frame");
  const frame = selected === "end" || (selected === "menu" && size === "375" && page === "home")
    || (selected === "palette" && page === "home") ? selected : "top";
  const filter = { page, size, frame };
  function options(key, title, labels) {
    return `<nav aria-label="${title}">${Object.entries(labels).map(([id, label]) => {
      if (key === "frame" && id === "menu" && (size !== "375" || page !== "home")) return "";
      if (key === "frame" && id === "palette" && page !== "home") return "";
      const query = new URLSearchParams({ ...filter, [key]: id });
      return `<a href="?${query}" ${filter[key] === id ? 'aria-current="true"' : ""}>${label}</a>`;
    }).join("")}</nav>`;
  }
  const numbers = Object.fromEntries(Object.entries(sizes).map(([w, h]) => [w, `${w}×${h}`]));
  return `<!doctype html><html lang="ru"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Сравнение · ${pages[page]} · ${numbers[size]} · ${frames[frame]}</title>
  <style>
    body { margin: 0; background: #e8e9eb; color: #24252b; font: 15px/1.35 system-ui,sans-serif; }
    main { padding: clamp(16px,2.4vw,48px); }
    header, nav, section { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    header { justify-content: space-between; padding-bottom: 24px; border-bottom: 1px solid #bec1c6; }
    h1 { margin: 0; font-size: 22px; letter-spacing: -.03em; }
    nav { gap: 2px; padding: 3px; border-radius: 12px; background: #d7d9de; }
    a { color: inherit; text-decoration: none; }
    nav a { padding: 9px 12px; font-size: 14px; border-radius: 9px; }
    a:hover, a:focus-visible { text-decoration: underline; text-underline-offset: .15em; }
    [aria-current] { background: white; box-shadow: 0 1px 3px #0001; }
    .strip { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 24px; max-width: ${size * 3 + 48}px; margin: auto; }
    figure { margin: 0; }
    figcaption { margin: 24px 0 16px; }
    figcaption a { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 600; }
    b { font: 600 14px/28px system-ui; width: 28px; text-align:center; color:white; background:#24252b; border-radius:6px; }
    img { display: block; width: 100%; height: auto; box-shadow: 0 3px 12px #24252b16; }
    p { margin: 24px auto 0; text-align:center; color: #4b505b; }
    @media(max-width:850px) { .strip { grid-template-columns: 1fr; } nav a { padding-inline: 8px; } img {max-width:${size}px;} }
  </style>
  <main><header><h1>Портфолио · Итерация 1</h1><section>
    ${options("page", "Страница", pages)}
    ${options("size", "Размер окна", numbers)}
    ${options("frame", "Состояние", frames)}
  </section></header>
  <div class="strip">${Array.from(variants, ([key, name]) => {
    const file = `/shots/${key}-${size}-${page}-${frame}.webp`;
    const state = ["palette", "menu"].includes(frame) ? "&amp;open=" + frame : "";
    return `<figure>
      <figcaption><a href="${paths[page]}?variant=${key}${state}"><b>${key}</b> ${name} ↗</a></figcaption>
      <a href="${file}"><img width="${size}" height="${sizes[size]}" src="${file}"
        alt="${name} · ${pages[page]} · ${frames[frame]} · ${numbers[size]}"></a>
    </figure>`;
  }).join("")}</div>
  <p>Нажмите на снимок для просмотра в полном размере или на название для перехода к прототипу.</p></main></html>`;
}
