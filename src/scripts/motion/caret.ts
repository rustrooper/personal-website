import { observeMotion } from "./lifecycle";

const timing = { hold: 2300, erase: 55, gap: 220, type: 95 };

function setupCaret(slot: HTMLElement) {
  const words: string[] = JSON.parse(slot.dataset.words!);
  const ending = slot.dataset.ending!;
  const typed = slot.querySelector<HTMLElement>(".typed")!;
  if (words.length < 2) return;

  let index = 0;
  let letters = 0;
  let timer: number | undefined;

  function render(complete: boolean) {
    typed.textContent =
      words[index].slice(0, letters) + (complete ? ending : "");
    typed.toggleAttribute("data-holding", complete);
  }

  function hold(active = true) {
    letters = words[index].length;
    render(true);
    if (active) timer = window.setTimeout(erase, timing.hold);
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

  slot.setAttribute("data-enhanced", "");
  typed.hidden = false;
  observeMotion(
    ({ active }) => {
      window.clearTimeout(timer);
      slot.toggleAttribute("data-running", active);
      hold(active);
    },
    { respectReducedMotion: false },
  );
}

const slot = document.querySelector<HTMLElement>("[data-typewriter]");
if (slot) setupCaret(slot);
