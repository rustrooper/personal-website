import { paletteKey, parsePalette } from "../lib/themes";

const picker = document.querySelector<HTMLElement>(".palette")!;
const toggle = picker.querySelector("button")!;
const group = picker.querySelector<HTMLElement>("#samples")!;
const samples = [...group.querySelectorAll("input")];
const root = document.documentElement;
const hover = matchMedia("(any-hover: hover)");
let entry: PointerEvent | undefined;
let releaseTimer: number;

function select(value: string | null | undefined) {
  const id = parsePalette(value);
  root.dataset.palette = id;
  const current = samples.findIndex((sample) => sample.value === id);
  samples[current].checked = true;
  samples.forEach((sample, index) => {
    sample.parentElement!.dataset.depth = String(
      (index - current + samples.length) % samples.length,
    );
  });
  return id;
}

function releaseStack() {
  clearTimeout(releaseTimer);
  entry = undefined;
  toggle.removeAttribute("data-at-stack");
}

function setOpen(open: boolean, keyboard = false) {
  releaseStack();
  if (open) document.dispatchEvent(new Event("palette-open"));
  group.inert = !open;
  // On narrow screens the toggle leaves the tab order while samples are open.
  if (
    open &&
    (keyboard ||
      (toggle.matches(":focus") && matchMedia("(width < 768px)").matches))
  ) {
    group.toggleAttribute("data-keyboard", keyboard);
    group
      .querySelector<HTMLInputElement>(":checked")!
      .focus({ preventScroll: true });
  }
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute(
    "aria-label",
    open ? "Закрыть выбор палитры" : "Выбрать палитру",
  );
}

function commitSelection(sample: HTMLInputElement) {
  const id = select(sample.value);
  try {
    localStorage.setItem(paletteKey, id);
  } catch {
    // The selection still applies to this document.
  }
}

group.addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement) commitSelection(event.target);
});

// WebKit stops at the group boundaries. Leave the other keys to native radios.
// https://www.w3.org/WAI/ARIA/apg/patterns/radio/
group.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const first = samples[0];
  const last = samples[samples.length - 1];
  const back = event.key === "ArrowLeft" || event.key === "ArrowUp";
  const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
  if ((back && event.target === first) || (forward && event.target === last)) {
    event.preventDefault();
    const next = back ? last : first;
    commitSelection(next);
    next.focus({ preventScroll: true });
  }
});

picker.addEventListener("pointerenter", (event) => {
  if (
    hover.matches &&
    event.pointerType === "mouse" &&
    !event.buttons &&
    group.inert
  ) {
    setOpen(true);
    // Keep an immediate click on the stack targeted at the original button.
    entry = event;
    toggle.toggleAttribute("data-at-stack", true);
    releaseTimer = window.setTimeout(releaseStack, 160);
  }
});
picker.addEventListener("pointermove", (event) => {
  if (
    entry &&
    (entry.clientX !== event.clientX || entry.clientY !== event.clientY)
  )
    releaseStack();
});
picker.addEventListener("pointerleave", (event) => {
  if (
    event.pointerType === "mouse" &&
    !(
      group.hasAttribute("data-keyboard") &&
      group.contains(document.activeElement)
    )
  )
    setOpen(false);
});
toggle.addEventListener("click", (event) => {
  setOpen(group.inert || !!entry, event.detail === 0);
});
document.addEventListener("menu-open", () => setOpen(false));
document.addEventListener("keydown", (event) => {
  if (!group.inert) {
    releaseStack();
    group.toggleAttribute("data-keyboard", true);
  }
  if (event.key === "Escape" && !group.inert) {
    setOpen(false);
    toggle.focus();
  }
});
document.addEventListener("pointerdown", (event) => {
  group.removeAttribute("data-keyboard");
  if (
    !group.inert &&
    event.target instanceof Node &&
    !picker.contains(event.target)
  )
    setOpen(false);
});
picker.addEventListener("focusout", (event) => {
  if (
    !group.inert &&
    !(
      event.relatedTarget instanceof Node &&
      picker.contains(event.relatedTarget)
    )
  )
    setOpen(false);
});

select(root.dataset.palette);
picker.hidden = false;

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  setOpen(false);
  try {
    select(localStorage.getItem(paletteKey));
  } catch {
    // Keep the cached document's selection if storage is blocked.
  }
});
