const preview = document.querySelector("#preview");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const menu = preview.querySelector("[data-menu-toggle]");
const palette = preview.querySelector("[data-palette-toggle]");
const papers = preview.querySelector("#papers");

function toggle(button, open) {
  button.setAttribute("aria-expanded", String(open));
  if (button === menu) {
    button.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  } else {
    button.setAttribute("aria-label", open ? "Закрыть выбор палитры" : "Выбрать палитру");
    papers.hidden = !open;
  }
}

for (const button of [menu, palette]) {
  const panel = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", (event) => {
    const open = button.getAttribute("aria-expanded") !== "true";
    toggle(button === menu ? palette : menu, false);
    toggle(button, open);
    if (open && button === palette && !event.detail) {
      papers.querySelector(":checked").focus({ preventScroll: true });
    }
  });
  const dismiss = (event) => {
    if (event.target.closest("#prototype") || button.getAttribute("aria-expanded") !== "true") return;
    if (!button.contains(event.target) && !panel.contains(event.target)) toggle(button, false);
  };
  document.addEventListener("click", dismiss);
  document.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) dismiss(event);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
      toggle(button, false);
      button.focus();
    }
  });
}
matchMedia("(max-width: 540px)").addEventListener("change", () => toggle(menu, false));

function setInk(input) {
  input.checked = true;
  document.documentElement.dataset.paper = input.value;
  for (const link of preview.querySelectorAll("a[href]:not([download])")) {
    if (link.origin !== location.origin || link.getAttribute("href").startsWith("#")) continue;
    const url = new URL(link.href);
    if (input.value === "default") url.searchParams.delete("tone");
    else url.searchParams.set("tone", input.value);
    link.href = url.href;
  }
}

const selected = new URL(location.href).searchParams.get("tone");
const choice = [...papers.querySelectorAll("input")].find((item) => item.value === selected);
if (choice) setInk(choice);
papers.addEventListener("change", (event) => setInk(event.target));

function typewriter(opening) {
  const button = opening.querySelector(".motion");
  const slot = opening.querySelector(".slot");
  const word = slot.querySelector(".word");
  const words = slot.dataset.words.split(" ");
  let index = 0;
  let timer;
  let paused = false;

  function hold() {
    word.classList.add("resting");
    timer = setTimeout(erase, 2300);
  }

  function erase() {
    word.classList.remove("resting");
    word.textContent = word.textContent.slice(0, -1);
    if (word.textContent) {
      timer = setTimeout(erase, 55);
    } else {
      index = (index + 1) % words.length;
      timer = setTimeout(write, 220);
    }
  }

  function write() {
    word.textContent = words[index].slice(0, word.textContent.length + 1);
    if (word.textContent === words[index]) hold();
    else timer = setTimeout(write, 95);
  }

  function update() {
    clearTimeout(timer);
    opening.classList.toggle("is-writing", !reduced.matches);
    opening.classList.toggle("paused", paused);
    button.hidden = slot.hidden = reduced.matches;
    button.title = paused ? "Продолжить анимацию" : "Остановить анимацию";
    button.setAttribute("aria-label", button.title);
    word.textContent = words[index];
    if (!reduced.matches && !paused && !document.hidden) hold();
  }

  button.addEventListener("click", () => {
    paused = !paused;
    update();
  });
  reduced.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  update();
}

const opening = preview.querySelector(".opening");
if (opening) {
  typewriter(opening);
  const sections = [opening, preview.querySelector("#projects")];
  let frame;
  function paint() {
    frame = undefined;
    const progress = sections.map((section) => {
      const { top, height } = section.getBoundingClientRect();
      return Math.min(1, Math.max(0, (-top / height - .7) / .3));
    });
    sections.forEach((section, i) => section.style.setProperty("--turn-out", progress[i]));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function setup() {
    cancelAnimationFrame(frame);
    frame = undefined;
    preview.removeEventListener("scroll", schedule);
    if (reduced.matches) {
      sections.forEach((section) => section.style.removeProperty("--turn-out"));
    } else {
      preview.addEventListener("scroll", schedule);
      schedule();
    }
  }
  reduced.addEventListener("change", setup);
  setup();
}
