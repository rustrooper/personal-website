// Прототип C. Как далеко можно раздвинуть буквы и сохранить быстрый путь к работам?
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  out: 'M5 19 19 5M6 5h13v13',
  document: 'M3 4h12l6 6v10H3zM14 4v7h7M7 10h3M7 15h9',
  copy: 'M8 8h13v13H8zM3 16V3h13',
  down: 'M12 3v13m-6-6 6 6 6-6M3 20h18',
  terminal: 'm3 5 7 7-7 7m10 0h8',
};

function icon(name) {
  return `<svg aria-hidden="true" class="symbol" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="${paths[name]}"/></svg>`;
}

function coil() {
  const turns = Array.from({ length: 14 }, (_, index) =>
    `<ellipse cx="${26 + 9 * index}" cy="48" rx="18" ry="43" />`).join("");
  return `<svg class="coil" aria-hidden="true" viewBox="0 0 169 96" preserveAspectRatio="none" stroke="currentColor" stroke-width="3" fill="none">
    <g transform="translate(7 0) skewX(-8)">${turns}</g></svg>`;
}

function header({ links, profile, page }) {
  const options = Array.from({ length: 8 }, (_, index) => {
    const name = index ? `Палитра ${index + 1}` : "Базовая";
    return `<label class="sample" title="${name}" data-tone="${index + 1}">
      <input type="radio" name="palette" aria-label="${name}" value="${index + 1}" ${index ? "" : "checked"}>
      <span></span></label>`;
  }).join("");

  return `<header class="mast">
    <a class="stamp" href="${links.home}" aria-label="${profile.name} — на главную">ДС</a>
    <button type="button" class="menu-key" data-menu-toggle aria-controls="primary" aria-expanded="false" aria-label="Открыть меню" hidden>
      Меню <span aria-hidden="true"></span>
    </button>
    <nav id="primary" aria-label="Основная навигация">
      <a href="${links.home}" ${page === "home" ? 'aria-current="page"' : ""}>Главная</a>
      <a href="${links.resume}">Резюме ${icon("out")}</a>
    </nav>
    <span class="scale" aria-hidden="true"></span>
    <button type="button" data-palette-toggle aria-controls="samples" aria-expanded="false" aria-label="Выбрать палитру" hidden>
      <span aria-hidden="true"></span>
    </button>
    <div id="samples" role="group" aria-label="Палитра" hidden>${options}</div>
  </header>`;
}

function intro({ profile, links }) {
  const [first, last] = profile.name.split(" ");
  const { words, closing, ending } = profile;
  return `<section class="lead">
    <div class="roll">
      <h1>
        <span class="byline"><span class="first">Я ${coil()}<strong>${first}</strong></span> <strong class="last">${last},</strong></span>
        ${profile.role} ${profile.city}. ${profile.intro}
        <strong>${closing}
          <span class="seed">${words[0]}</span><span class="slot" data-words="${words.join(" ")}" data-wide="${words[1]}" aria-hidden="true" hidden><span></span></span>
          ${ending}</strong>
      </h1>
      <div class="actions">
        <a class="key" href="${profile.telegram}">Написать в Telegram ${icon("out")}</a>
        <a class="text-link" href="${links.resume}">Резюме ${icon("document")}</a>
        <button type="button" class="pause" aria-label="Остановить анимацию" title="Остановить анимацию" hidden></button>
      </div>
    </div>
  </section>`;
}

function contacts({ links, profile }) {
  return `<section class="contacts">
    <div class="roll">
      <h2>Контакты</h2>
      <p>${profile.contactBefore} <a href="${profile.telegram}">${profile.contactLink}</a>${profile.contactAfter}</p>
      <div class="actions">
        <a class="text-link" href="${profile.github}">GitHub ${icon("out")}</a>
        <a class="text-link" href="${links.resume}">Резюме ${icon("document")}</a>
      </div>
    </div>
  </section>`;
}

function home(data) {
  const list = data.projects.map(({ slug, href, title, summary }) =>
    `<li>
      <h3>
        <a id="project-${slug}" href="${href}">
          <span data-work="${slug}">${title}</span>
          <span class="dial" aria-hidden="true">${icon("arrow")}</span>
        </a>
      </h3>
      <p>${summary}</p>
    </li>`).join("");
  return `${intro(data)}
    <section id="projects">
      <div class="roll">
        <h2>Проекты <span aria-hidden="true">(${String(data.projects.length).padStart(2, "0")})</span></h2>
        <ol role="list">${list}</ol>
      </div>
    </section>
    ${contacts(data)}`;
}

function article(data) {
  const { project, links } = data;
  const { image, title, slug, body, technologies } = project;
  const figure = image ? `<figure>
    <img src="${image.src}" width="${image.width}" height="${image.height}" alt="${image.alt}">
    <figcaption>${image.caption}</figcaption>
  </figure>` : "";
  return `<article>
    <div class="back">
      <a class="text-link" data-return href="${links.projects}">${icon("back")} К проектам</a>
      ${coil()}
    </div>
    <h1 data-work="${slug}">${title}</h1>
    <p class="product">${body[0]}</p>
    ${figure}
    ${body.slice(1).map(text => `<p>${text}</p>`).join("")}
    <h2>Технологии</h2>
    <p class="technology">${technologies.join(", ")}</p>
  </article>
  ${contacts(data)}`;
}

function agent({ links, code }) {
  return `<div class="back">
      <a class="text-link" data-return href="${links.back}">${icon("back")} Вернуться к сайту</a>
      ${coil()}
    </div>
    <h1 lang="en">Agent Mode</h1>
    <div class="actions">
      <button type="button" data-copy class="key" hidden>${icon("copy")} Скопировать Markdown</button>
      <a class="text-link" download="portfolio.md" href="${links.file}">${icon("down")} Скачать portfolio.md</a>
    </div>
    <div data-status role="status"></div>
    <pre><code>${code}</code></pre>`;
}

export function render(data) {
  const screen = { home, case: article, agent }[data.page];
  return `<a class="skip" href="#content">Перейти к содержанию</a>
    <div class="edition">
      ${header(data)}
      <main class="${data.page}" id="content" tabindex="-1">${screen(data)}</main>
    </div>
    ${data.page === "agent" ? "" : `<a id="agent-link" href="${data.links.agent}" title="Открыть портфолио одним документом в Markdown" aria-label="Agent Mode" lang="en">
      ${icon("terminal")}<span>Agent Mode</span></a>`}`;
}
