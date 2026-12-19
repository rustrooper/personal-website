// Прототип B. Удобно ли читать портфолио как оглавление личного издания?
const paths = {
  arrow: "M3 12h18m-8-8 8 8-8 8",
  external: "M5 19 19 5M6 5h13v13",
  back: "M21 12H3m8-8-8 8 8 8",
  pause: "M9 6v12m6-12v12",
  play: "M8 5v14l11-7z",
  copy: "M8 8h13v13H8zM3 16V3h13",
  download: "M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5",
  markdown: "M2 18V6l5 6 5-6v12m6-12v12m-4-4 4 4 4-4",
};

function icon(name) {
  return `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

function ornament() {
  return `<svg class="ornament" viewBox="0 0 32 32" aria-hidden="true">
    ${[0, 90, 180, 270].map((turn) => `<path transform="rotate(${turn} 16 16)"
      d="M16 15C10 10 14 5 16 1c2 4 6 9 0 14ZM14 14C8 14 6 10 5 5c5 1 9 3 9 9Z"/>`).join("")}
  </svg>`;
}

function palette() {
  const papers = ["default", "pine", "sea", "sand", "iris", "berry", "moss", "graphite"];
  const samples = papers.map((id, i) => {
    const name = i ? `Палитра ${i + 1}` : "Базовая";
    return `<label data-paper="${id}" title="${name}">
      <input type="radio" name="paper" value="${id}" aria-label="${name}" ${i ? "" : "checked"}>
      <span></span>
    </label>`;
  });
  return `<div class="inks">
    <button data-palette-toggle aria-label="Выбрать палитру" aria-controls="papers" aria-expanded="false">
      <span aria-hidden="true"></span>
    </button>
    <div id="papers" role="group" aria-label="Выбрать палитру" hidden>${samples.join("")}</div>
  </div>`;
}

function heading({ page, profile, links }) {
  return `<header class="mast">
    <a class="stamp" href="${links.home}" aria-label="${profile.name} — на главную"><span>ДС</span></a>
    <button data-menu-toggle aria-controls="menu" aria-expanded="false" aria-label="Открыть меню">
      Меню <span aria-hidden="true"></span>
    </button>
    <nav id="menu" aria-label="Основная навигация">
      <a href="${links.home}" ${page === "home" ? 'aria-current="page"' : ""}>Главная</a>
      <a href="${links.projects}">Проекты</a>
      <a href="${links.resume}">Резюме ${icon("external")}</a>
    </nav>
    ${palette()}
  </header>`;
}

function contacts({ profile, links }) {
  return `<section class="contacts">
    <h2>Контакты ${ornament()}</h2>
    <p>${profile.contactBefore} <a href="${profile.telegram}">${profile.contactLink}</a>${profile.contactAfter}</p>
    <div class="actions">
      <a href="${profile.github}">GitHub ${icon("external")}</a>
      <a href="${links.resume}">Резюме ${icon("external")}</a>
    </div>
  </section>`;
}

const folio = (i) => String(i + 1).padStart(2, "0");

function home({ profile: p, projects, links }) {
  return `<section class="opening"><div>
    <h1 class="intro">
      <span class="byline"><i>Я</i> <strong>${p.name}</strong>,</span>
      ${p.role} ${p.city}. ${p.intro}
      <strong class="closing">${p.closing}
        <span class="ending"><span class="original">${p.words[0]}</span><span class="slot" aria-hidden="true"
          data-words="${p.words.join(" ")}" data-wide="${p.words[1]}" hidden><span class="word"></span></span> ${p.ending}</span></strong>
    </h1>
    <div class="actions">
      <a class="primary" href="${p.telegram}">Написать в Telegram ${icon("external")}</a>
      <a href="${links.resume}">Резюме ${icon("external")}</a>
      <button class="motion" aria-label="Остановить анимацию" hidden>${icon("pause")}${icon("play")}</button>
    </div>
  </div></section>
  <section id="projects"><div>
    <h2>Проекты ${ornament()}</h2>
    <ol class="contents">
      ${projects.map((item, i) => `<li>
        <h3><a id="project-${item.slug}" href="${item.href}">
          <span class="title" data-slug="${item.slug}">${item.title}</span>
          <span class="leader" aria-hidden="true"></span>
          <span class="folio" aria-hidden="true">${folio(i)} ${icon("arrow")}</span>
        </a></h3>
        <p>${item.summary}</p>
      </li>`).join("")}
    </ol>
  </div></section>`;
}

function article({ project, projects, links }) {
  const { title, slug, body, image, technologies } = project;
  return `<article class="feature">
    <div class="running">
      <a href="${links.projects}" data-return>${icon("back")} К проектам</a>
      <span class="folio">${folio(projects.findIndex((p) => p.slug === slug))}</span>
    </div>
    <h1 data-slug="${slug}">${title}</h1>
    <p class="lead">${body[0]}</p>
    ${image ? `<figure>
      <img src="${image.src}" alt="${image.alt}" width="${image.width}" height="${image.height}">
      <figcaption>${image.caption}</figcaption>
    </figure>` : ""}
    ${body.slice(1).map((text) => `<p>${text}</p>`).join("")}
    <h2>Технологии ${ornament()}</h2>
    <p class="technologies">${technologies.join(", ")}</p>
  </article>`;
}

function documentPage({ links, code }) {
  return `<div class="running">
      <a href="${links.back}" data-return>${icon("back")} Вернуться к сайту</a>
      ${ornament()}
    </div>
    <h1>Agent Mode</h1>
    <div class="actions">
      <button class="primary" data-copy hidden>${icon("copy")} Скопировать Markdown</button>
      <a href="${links.file}" download="portfolio.md">${icon("download")} Скачать portfolio.md</a>
    </div>
    <p data-status role="status"></p>
    <pre><code>${code}</code></pre>`;
}

export function render(data) {
  const page = { home, case: article, agent: documentPage }[data.page];
  const agent = data.page === "agent";
  return `<a class="skip" href="#content">Перейти к содержанию</a>
    <div class="edition">
      ${heading(data)}
      <main id="content" class="${data.page}" tabindex="-1">
        ${page(data)}
        ${agent ? "" : contacts(data)}
      </main>
    </div>
    ${agent ? "" : `<a href="${data.links.agent}" id="agent-link" aria-label="Agent Mode"
      title="Открыть портфолио одним документом в Markdown">${icon("markdown")}<span>Agent Mode</span></a>`}`;
}
