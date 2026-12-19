// A · Страница полностью читается и без этого модуля.
const preview = document.querySelector("#preview");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(width < 768px)");
const menu = preview.querySelector("[data-menu-toggle]");
const palette = preview.querySelector("[data-palette-toggle]");
const samples = preview.querySelector("#samples");

function expand(button, open) {
  const isMenu = button === menu;
  const labels = isMenu
    ? ["Открыть меню", "Закрыть меню"]
    : ["Выбрать палитру", "Закрыть выбор палитры"];
  button.setAttribute("aria-expanded", String(open));
  button.setAttribute("aria-label", labels[Number(open)]);
  if (!isMenu) samples.hidden = !open;
}

for (const toggle of [menu, palette]) {
  const group = toggle.parentElement;
  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";

  toggle.addEventListener("click", event => {
    expand(toggle === menu ? palette : menu, false);
    expand(toggle, !isOpen());
    if (toggle === palette && isOpen() && event.detail === 0) {
      samples.querySelector(":checked").focus();
    }
  });
  document.addEventListener("click", event => {
    if (event.target.closest("#prototype")) return;
    if (isOpen() && !group.contains(event.target)) expand(toggle, false);
  });
  document.addEventListener("focusin", event => {
    if (event.target.closest("#prototype")) return;
    if (isOpen() && !group.contains(event.target) && event.target.matches(":focus-visible")) {
      expand(toggle, false);
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) {
      expand(toggle, false);
      toggle.focus();
    }
  });
}

narrow.addEventListener("change", () => expand(menu, false));
palette.parentElement.hidden = false;

// Локальная проба. Сохраняем образец только при переходе по внутренним ссылкам.
function applyTone(tone) {
  const input = samples.querySelector(`input[value="${tone}"]`);
  input.checked = true;
  document.documentElement.dataset.tone = tone;
  const swatch = input.nextElementSibling;
  palette.style.setProperty("--sample", getComputedStyle(swatch).getPropertyValue("--sample"));

  function tintedUrl(href) {
    const url = new URL(href);
    if (tone === "0") url.searchParams.delete("tone");
    else url.searchParams.set("tone", tone);
    return url;
  }
  history.replaceState(history.state, "", tintedUrl(location.href));
  for (const link of preview.querySelectorAll('a[href]:not([download], .skip)')) {
    if (link.origin === location.origin) link.href = tintedUrl(link.href);
  }
}

const initialTone = new URL(location.href).searchParams.get("tone");
if (/^[0-7]$/.test(initialTone)) applyTone(initialTone);
samples.addEventListener("change", event => applyTone(event.target.value));

function setupTyping(slot) {
  const words = slot.dataset.words.split(" ");
  const typed = slot.querySelector(".typed");
  const button = preview.querySelector(".pause");
  const intro = preview.querySelector(".intro");
  slot.dataset.longest = words.reduce((a, b) => a.length > b.length ? a : b);
  let index = 0;
  let timer;
  let paused = false;

  function hold() {
    typed.classList.add("holding");
    timer = setTimeout(erase, 2300);
  }
  function erase() {
    typed.classList.remove("holding");
    typed.textContent = typed.textContent.slice(0, -1);
    if (typed.textContent) {
      timer = setTimeout(erase, 55);
    } else {
      index = (index + 1) % words.length;
      timer = setTimeout(typeLetter, 220);
    }
  }
  function typeLetter() {
    const word = words[index];
    typed.textContent = word.slice(0, typed.textContent.length + 1);
    if (typed.textContent === word) hold();
    else timer = setTimeout(typeLetter, 95);
  }
  function update() {
    clearTimeout(timer);
    const running = !reduced.matches && !paused && !document.hidden;
    button.hidden = reduced.matches;
    button.title = paused ? "Продолжить анимацию" : "Остановить анимацию";
    button.setAttribute("aria-label", button.title);
    button.classList.toggle("paused", paused);
    slot.hidden = reduced.matches;
    intro.classList.toggle("enhanced", !reduced.matches);
    intro.classList.toggle("typing", running);
    typed.textContent = words[index];
    if (running) hold();
  }
  button.addEventListener("click", () => {
    paused = !paused;
    update();
  });
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  update();
}

function setupExit() {
  const sections = [...preview.querySelectorAll(".home section")];
  let frame;
  function paint() {
    frame = null;
    const selection = !document.getSelection().isCollapsed;
    const amounts = sections.map(section => {
      if (selection || reduced.matches) return 0;
      const { top, height } = section.getBoundingClientRect();
      return Math.max(0, Math.min(1, (-top / height - .7) / .3));
    });
    sections.forEach((section, index) => section.style.setProperty("--exit", amounts[index]));
  }
  function schedule() {
    frame ??= requestAnimationFrame(paint);
  }
  function refresh() {
    for (const [target, event] of [[preview, "scroll"], [document, "selectionchange"], [window, "resize"]]) {
      if (reduced.matches) target.removeEventListener(event, schedule);
      else target.addEventListener(event, schedule);
    }
    schedule();
  }
  reduced.addEventListener("change", refresh);
  refresh();
}

const slot = preview.querySelector(".slot");
if (slot) {
  setupTyping(slot);
  setupExit();
}
