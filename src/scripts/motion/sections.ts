import { getExitProgress } from "../../lib/motion/exit-progress";
import { observeMotion } from "./lifecycle";

const sections = Array.from(
  document.querySelectorAll<HTMLElement>("#content > section"),
  (section) => ({
    section,
    content: section.querySelector<HTMLElement>("[data-section-content]")!,
  }),
);
let frame = 0;
let enabled = false;
const resize = new ResizeObserver(schedule);

function render() {
  frame = 0;
  const selection = document.getSelection();
  const range =
    selection?.isCollapsed === false ? selection.getRangeAt(0) : null;
  const progress = sections.map(({ section }) => {
    if (section.matches(":focus-within") || range?.intersectsNode(section))
      return 0;
    const { top, height } = section.getBoundingClientRect();
    return getExitProgress(top, height);
  });
  sections.forEach(({ content }, index) => {
    if (progress[index] === 0) content.style.removeProperty("--exit-progress");
    else content.style.setProperty("--exit-progress", String(progress[index]));
  });
}

function schedule() {
  if (enabled && !frame) frame = requestAnimationFrame(render);
}

observeMotion(({ active, reduced }) => {
  const next = active && !reduced;
  if (enabled === next) return;
  enabled = next;
  if (enabled) {
    window.addEventListener("scroll", schedule, { passive: true });
    document.addEventListener("selectionchange", schedule);
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    for (const { section } of sections) resize.observe(section);
    schedule();
  } else {
    window.removeEventListener("scroll", schedule);
    document.removeEventListener("selectionchange", schedule);
    document.removeEventListener("focusin", schedule);
    document.removeEventListener("focusout", schedule);
    resize.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    for (const { content } of sections)
      content.style.removeProperty("--exit-progress");
  }
});
