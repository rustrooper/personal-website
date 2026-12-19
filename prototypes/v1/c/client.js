const preview = document.querySelector("#preview");
const mast = preview.querySelector(".mast");
const menu = mast.querySelector("[data-menu-toggle]");
const palette = mast.querySelector("[data-palette-toggle]");
const samples = mast.querySelector("#samples");
const compact = matchMedia("(max-width: 600px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const radios = [...samples.querySelectorAll("input")];
let open = null;

function setPanel(button) {
  open = button;
  samples.hidden = open !== palette;
  menu.setAttribute("aria-expanded", open === menu);
  menu.setAttribute("aria-label", open === menu ? "Закрыть меню" : "Открыть меню");
  palette.setAttribute("aria-expanded", open === palette);
  palette.setAttribute("aria-label", open === palette ? "Закрыть выбор палитры" : "Выбрать палитру");
}

function changeWidth() {
  setPanel(null);
  menu.hidden = !compact.matches;
}

function applyTone(value) {
  const radio = radios.find(input => input.value === value) ?? radios[0];
  radio.checked = true;
  document.documentElement.dataset.tone = radio.value;
  for (const link of preview.querySelectorAll("a[href]:not([download], .skip)")) {
    if (link.origin !== location.origin) continue;
    const url = new URL(link.href);
    if (radio === radios[0]) url.searchParams.delete("tone");
    else url.searchParams.set("tone", radio.value);
    link.href = url.href;
  }
}

mast.classList.add("ready");
changeWidth();
compact.addEventListener("change", changeWidth);
palette.hidden = false;
radios.forEach((radio, i) => radio.parentElement.style.setProperty("--i", i));
applyTone(new URL(location.href).searchParams.get("tone"));

menu.addEventListener("click", () => setPanel(open === menu ? null : menu));
palette.addEventListener("click", event => {
  setPanel(open === palette ? null : palette);
  if (open && event.detail === 0) samples.querySelector(":checked").focus();
});
samples.addEventListener("change", event => {
  applyTone(event.target.value);
  const url = new URL(location.href);
  url.searchParams.set("tone", event.target.value);
  history.replaceState(history.state, "", url);
});
function closeOutside(event) {
  if (!open || open.contains(event.target) || event.target.closest("#prototype")) return;
  const panel = document.getElementById(open.getAttribute("aria-controls"));
  if (!panel.contains(event.target)) setPanel(null);
}
document.addEventListener("click", closeOutside);
document.addEventListener("keydown", event => {
  if (open && event.key === "Escape") {
    open.focus();
    setPanel(null);
  }
  if (open && event.key === "Tab") {
    document.addEventListener("focusin", closeOutside, { once: true });
  }
});

function typeAdjective(lead) {
  const slot = lead.querySelector(".slot");
  const typed = slot.querySelector("span");
  const words = slot.dataset.words.split(" ");
  const pause = lead.querySelector(".pause");
  let index = 0;
  let timer;
  let paused = false;

  function type() {
    typed.textContent = words[index].slice(0, typed.textContent.length + 1);
    if (typed.textContent === words[index]) hold();
    else timer = setTimeout(type, 95);
  }

  function erase() {
    typed.classList.remove("rest");
    typed.textContent = typed.textContent.slice(0, -1);
    if (typed.textContent) timer = setTimeout(erase, 55);
    else {
      index = (index + 1) % words.length;
      timer = setTimeout(type, 220);
    }
  }

  function hold() {
    typed.classList.add("rest");
    timer = setTimeout(erase, 2300);
  }

  function update() {
    clearTimeout(timer);
    const running = !reduced.matches && !paused && !document.hidden;
    pause.hidden = slot.hidden = reduced.matches;
    pause.title = paused ? "Продолжить анимацию" : "Остановить анимацию";
    pause.setAttribute("aria-label", pause.title);
    lead.classList.toggle("playing", running);
    lead.classList.toggle("paused", !reduced.matches && !running);
    typed.textContent = words[index];
    if (running) hold();
  }

  pause.addEventListener("click", () => {
    paused = !paused;
    update();
  });
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  update();
}

function bendLetters(name) {
  function bend(amount) {
    name.style.setProperty("--compression", 1 - amount * .32);
    name.style.setProperty("--pull", 1 + amount * .04);
    name.style.setProperty("--press", 1 - amount * .045);
  }
  name.addEventListener("pointermove", event => {
    if (event.buttons || reduced.matches) return;
    const rect = name.getBoundingClientRect();
    bend((event.clientX - rect.x) / rect.width * 1.6 - .8);
  });
  name.addEventListener("pointerdown", () => {
    if (!reduced.matches) bend(1);
  });
  for (const kind of ["pointerleave", "pointerup", "pointercancel"]) {
    name.addEventListener(kind, () => bend(0));
  }
  reduced.addEventListener("change", () => bend(0));
}

function fadeSections() {
  const sections = [...preview.querySelectorAll(".home section")];
  let frame;
  function paint() {
    frame = null;
    const selected = !document.getSelection().isCollapsed;
    const progress = sections.map(section => {
      const { top, height } = section.getBoundingClientRect();
      if (selected || !height) return 0;
      return Math.max(0, Math.min(1, (-top / height - .7) / .3));
    });
    sections.forEach((section, i) => section.style.setProperty("--exit", progress[i]));
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function update() {
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = null;
      preview.removeEventListener("scroll", queue);
      document.removeEventListener("selectionchange", queue);
      sections.forEach(section => section.style.removeProperty("--exit"));
    } else {
      preview.addEventListener("scroll", queue, { passive: true });
      document.addEventListener("selectionchange", queue);
      queue();
    }
  }
  reduced.addEventListener("change", update);
  update();
}

const lead = preview.querySelector(".lead");
if (lead) {
  typeAdjective(lead);
  bendLetters(lead.querySelector(".byline"));
  fadeSections();
}
