// https://developer.mozilla.org/en-US/docs/Web/API/Navigation/updateCurrentEntry
// Keep the reading position on the originating entry, never in shared storage.
interface Position {
  id: string;
  path: string;
  top: number;
  width: number;
  height: number;
}
function position(
  entry: NavigationHistoryEntry | undefined,
): Position | undefined {
  return entry?.getState()?.portfolio;
}
function sameTab(event: MouseEvent) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
const nav = window.navigation;
if (nav?.currentEntry && document.getElementById("projects")) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-project]",
  )) {
    link.addEventListener("click", (event) => {
      if (!sameTab(event) || link.target) return;
      const portfolio: Position = {
        id: link.id,
        path: link.pathname,
        top: link.getBoundingClientRect().top,
        width: innerWidth,
        height: innerHeight,
      };
      nav.updateCurrentEntry({
        state: { ...nav.currentEntry?.getState(), portfolio },
      });
    });
  }
  // pageshow also runs on a return from the browser's back/forward cache.
  window.addEventListener("pageshow", () => {
    const entry = nav.currentEntry;
    if (!entry) return;
    const saved = position(entry);
    if (
      !saved ||
      nav.entries()[entry.index + 1]?.url !== location.origin + saved.path
    )
      return;
    const link = document.getElementById(saved.id);
    if (!link) return;
    requestAnimationFrame(() => {
      link.focus({ preventScroll: true });
      const { top, bottom } = link.getBoundingClientRect();
      if (saved.width !== innerWidth || saved.height !== innerHeight) {
        if (top < 0 || bottom > innerHeight)
          link.scrollIntoView({ block: "center" });
      } else if (Math.abs(top - saved.top) > 8) {
        window.scrollBy(0, top - saved.top);
      }
    });
  });
}

document
  .querySelector<HTMLAnchorElement>("a[data-return]")
  ?.addEventListener("click", (event) => {
    if (!sameTab(event) || !nav?.currentEntry) return;
    const entries = nav.entries();
    const current = nav.currentEntry.index;
    // Skip only fragment navigations within this case, e.g. the skip link.
    let index = current - 1;
    while (
      index >= 0 &&
      entries[index].url?.split("#")[0] === location.origin + location.pathname
    )
      index--;
    const previous = entries[index];
    if (
      !previous?.url ||
      new URL(previous.url).pathname !== "/" ||
      position(previous)?.path !== location.pathname
    )
      return;
    event.preventDefault();
    history.go(index - current);
  });
