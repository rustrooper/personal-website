import type Lenis from "lenis";
import { observeMotion } from "./lifecycle";

let instance: Lenis | undefined;
let enabled = false;
let input: AbortController | undefined;

const scrollKeys = new Set([
  "Tab",
  "Enter",
  " ",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

function cancelInertia() {
  if (instance?.isScrolling === "smooth") instance.reset();
}

function onKeyDown(event: KeyboardEvent) {
  if (scrollKeys.has(event.key)) cancelInertia();
}

observeMotion(async ({ active, reduced }) => {
  enabled = active && !reduced;
  if (!enabled) {
    input?.abort();
    input = undefined;
    instance?.destroy();
    instance = undefined;
    return;
  }
  try {
    // https://github.com/darkroomengineering/lenis#settings
    const { default: Lenis } = await import("lenis");
    if (!enabled || instance) return;
    instance = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      infinite: false,
      syncTouch: false,
      smoothKeyboard: false,
      stopInertiaOnNavigate: true,
    });
    input = new AbortController();
    const options = { capture: true, signal: input.signal };
    // Let native keyboard actions, focus and direct manipulation take over immediately.
    window.addEventListener("keydown", onKeyDown, options);
    window.addEventListener("pointerdown", cancelInertia, options);
    document.addEventListener("focusin", cancelInertia, options);
    window.addEventListener("hashchange", cancelInertia, options);
  } catch {
    // Native scrolling is available if the optional enhancement fails to load.
  }
});
