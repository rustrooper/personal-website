// A · Маленькие иллюстрации и ссылки в строке сохраняют ритм рассказа.
const icons = {
  city: `<circle cx="13" cy="8" r="6" fill="#ffb05e"/>
    <path d="M1 17h22M4 20h6m3 0h8M2 14l7-6v8m13-2-7-6v8" stroke="#3875ae" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  reagents: `<path d="M8 3h8m-6 0v7l-6 9q-.8 2 2 2h12q2.8 0 2-2l-6-9V3" stroke="#08866e" fill="none" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M8.2 14q2-1 4 0t4 0l3.5 6H5z" fill="#10b391"/><circle cx="11" cy="17" r="1" fill="#f3fbfd"/>`,
  "internal-portal": `<path d="M8 7V5q0-2 2-2h4q2 0 2 2v2" stroke="#bd571b" fill="none" stroke-width="2"/>
    <rect x="1" y="6" width="22" height="14" rx="3" fill="#f38729"/>
    <path d="M7 6v14m10-14v14" stroke="#ab4610" stroke-width="2"/><path d="M9 10h6" stroke="#fff4dd" stroke-width="2"/>`,
  tutormate: `<rect x="2" y="4" width="20" height="18" rx="4" fill="#5277d7"/>
    <path d="M2 10h20M7 2v4m10-4v4" stroke="#203c88" stroke-width="2" stroke-linecap="round"/>
    <path d="M8 15l3 3 5-6" fill="none" stroke="#fff" stroke-width="2"/>`,
  telegram: '<path fill="#268fce" d="M2 10 21 3q2-1 1 2l-3 15q-.3 1.5-2 .4L9 15l8-8-10 7-5-2q-2-1 0-2"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  markdown: '<path d="M2 18V6l6 6 6-6v12m5-12v12m-3-3 3 3 3-3" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>',
};

function icon(name) {
  return `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
}

function palette() {
  const options = Array.from({ length: 8 }, (_, position) => {
    const name = position ? `Палитра ${position + 1}` : "Базовая";
    return `<label class="sample" title="${name}">
      <input type="radio" name="palette" aria-label="${name}" value="${position}" ${position ? "" : "checked"}>
      <span class="swatch" aria-hidden="true"></span>
    </label>`;
  });

  return `<div class="palette" hidden>
    <button data-palette-toggle aria-controls="samples" aria-expanded="false" aria-label="Выбрать палитру">
      <span class="swatch" aria-hidden="true"></span>
    </button>
    <div id="samples" role="group" aria-label="Выбрать палитру" hidden>${options.join("")}</div>
  </div>`;
}

function header({ page, profile, links }) {
  const current = page === "home" ? "Главная" : page === "case" ? "Проекты" : "Agent Mode";
  return `<header>
    <a class="stamp" href="${links.home}" aria-label="${profile.name} — на главную"><span>ДС</span></a>
    <nav aria-label="Основная навигация">
      <button data-menu-toggle aria-controls="menu" aria-expanded="false" aria-label="Открыть меню">${current}</button>
      <div id="menu">
        <a href="${links.home}" ${page === "home" ? 'aria-current="page"' : ""}>Главная</a>
        <span aria-hidden="true">/</span>
        <a href="${links.resume}">Резюме</a>
      </div>
    </nav>
    ${palette()}
  </header>`;
}

function intro({ profile, links }) {
  const { name, role, city, intro, closing, words, ending, telegram } = profile;
  return `<section class="intro"><div>
    <h1>Я <strong>${name}</strong>, ${role} <span class="place">${icon("city")}${city}.</span>
      ${intro} <strong>${closing} <span class="ending"><span class="original">${words[0]}</span><span class="slot" data-words="${words.join(" ")}" aria-hidden="true" hidden><span class="typed"></span></span> ${ending}</span></strong></h1>
    <div class="actions">
      <a href="${telegram}">${icon("telegram")}Написать в Telegram</a>
      <a href="${links.resume}">Резюме</a>
      <button class="pause" aria-label="Остановить анимацию" hidden></button>
    </div>
  </div></section>`;
}

function projectList(projects) {
  return `<section id="projects"><div>
    <h2>Проекты</h2>
    <ul role="list">${projects.map(({ slug, href, title, summary }) => `
      <li><a class="work" id="project-${slug}" href="${href}">${icon(slug)}<span data-title="${slug}">${title}</span>${icon("arrow")}</a> ${summary}</li>`).join("")}
    </ul>
  </div></section>`;
}

function contacts({ links, profile }) {
  return `<section><div>
    <h2>Контакты</h2>
    <p>${profile.contactBefore} <a href="${profile.telegram}">${profile.contactLink}</a>${profile.contactAfter}</p>
    <div class="actions"><a href="${profile.github}">GitHub</a><a href="${links.resume}">Резюме</a></div>
  </div></section>`;
}

function article({ project, links, profile }) {
  const { slug, title, body, image, technologies } = project;
  return `<article>
    <h1 data-title="${slug}">${title}</h1>
    <p>${body[0]}</p>
    ${image ? `<figure>
      <img src="${image.src}" alt="${image.alt}" width="${image.width}" height="${image.height}">
      <figcaption>${image.caption}</figcaption>
    </figure>` : ""}
    ${body.slice(1).map(text => `<p>${text}</p>`).join("")}
    <h2>Технологии</h2>
    <p class="tools">${technologies.join(", ")}</p>
    <div class="actions">
      <a class="back" data-return href="${links.projects}">${icon("arrow")}К проектам</a>
      <a href="${profile.telegram}">Написать в Telegram</a>
      <a href="${links.resume}">Резюме</a>
    </div>
  </article>`;
}

function documentView({ links, code }) {
  return `<article class="document">
    <h1>Agent Mode</h1>
    <div class="actions">
      <a class="back" data-return href="${links.back}">${icon("arrow")}Вернуться к сайту</a>
      <button data-copy hidden>Скопировать Markdown</button>
      <a href="${links.file}" download="portfolio.md">Скачать portfolio.md</a>
    </div>
    <p role="status" data-status></p>
    <pre><code>${code}</code></pre>
  </article>`;
}

export function render(data) {
  const { page, links } = data;
  const content = page === "home" ? intro(data) + projectList(data.projects) + contacts(data)
    : page === "case" ? article(data) : documentView(data);
  return `<a class="skip" href="#content">Перейти к содержанию</a>
    <div class="sheet">
      ${header(data)}
      <main id="content" class="${page}" tabindex="-1">${content}</main>
    </div>
    ${page === "agent" ? "" : `<a id="agent-link" href="${links.agent}" aria-label="Agent Mode" title="Открыть портфолио одним документом в Markdown">
      ${icon("markdown")}<span>Agent Mode</span>
    </a>`}`;
}
