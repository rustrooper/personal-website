import { observeMotion } from "./lifecycle";

const timing = { hold: 2300, erase: 55, gap: 220, type: 95 };
const pauseKey = "portfolio:caret-paused";

function readPause() {
  try {
    return sessionStorage.getItem(pauseKey) === "true";
  } catch {
    return false;
  }
}

function setupCaret(slot: HTMLElement, button: HTMLButtonElement) {
  const words: string[] = JSON.parse(slot.dataset.words!);
  const ending = slot.dataset.ending!;
  const typed = slot.querySelector<HTMLElement>(".typed")!;
  if (words.length < 2) return;

  let index = 0;
  let letters = 0;
  let timer: number | undefined;
  let paused = readPause();
  let active = false;
  let reduced = false;

  function render(complete: boolean) {
    typed.textContent =
      words[index].slice(0, letters) + (complete ? ending : "");
    typed.toggleAttribute("data-holding", complete);
  }

  function hold() {
    letters = words[index].length;
    render(true);
    timer = window.setTimeout(erase, timing.hold);
  }

  function erase() {
    letters -= 1;
    render(false);
    if (letters > 0) {
      timer = window.setTimeout(erase, timing.erase);
    } else {
      index = (index + 1) % words.length;
      timer = window.setTimeout(typeLetter, timing.gap);
    }
  }

  function typeLetter() {
    letters += 1;
    if (letters === words[index].length) hold();
    else {
      render(false);
      timer = window.setTimeout(typeLetter, timing.type);
    }
  }

  function refresh() {
    window.clearTimeout(timer);
    const running = active && !reduced && !paused;
    slot.toggleAttribute("data-enhanced", !reduced);
    slot.toggleAttribute("data-running", running);
    typed.hidden = reduced;
    button.hidden = reduced;
    button.toggleAttribute("data-paused", paused);
    button.setAttribute(
      "aria-label",
      paused ? "Продолжить анимацию" : "Остановить анимацию",
    );
    button.title = button.getAttribute("aria-label")!;
    letters = words[index].length;
    render(true);
    if (running) hold();
  }

  button.addEventListener("click", () => {
    paused = !paused;
    try {
      sessionStorage.setItem(pauseKey, String(paused));
    } catch {
      // The current page can still be paused when storage is unavailable.
    }
    refresh();
  });

  observeMotion((state) => {
    active = state.active;
    reduced = state.reduced;
    refresh();
  });
}

const slot = document.querySelector<HTMLElement>("[data-typewriter]");
const button = document.querySelector<HTMLButtonElement>(".caret-pause");
if (slot && button) setupCaret(slot, button);
