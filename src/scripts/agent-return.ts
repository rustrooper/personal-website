export {};

interface AgentPosition {
  scrollY: number;
}

function sameTab(event: MouseEvent) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

// https://developer.mozilla.org/en-US/docs/Web/API/Navigation/updateCurrentEntry
const nav = window.navigation;
const entryLink =
  document.querySelector<HTMLAnchorElement>("[data-agent-entry]");
const returnLink = document.querySelector<HTMLAnchorElement>(
  "[data-agent-return]",
);

const dock = entryLink?.closest(".agent-dock");
if (dock) {
  // Some browsers scroll only enough to expose the focused element itself.
  document.addEventListener("focusin", (event) => {
    const target = event.target;
    if (
      !(target instanceof HTMLElement) ||
      target.tabIndex < 0 ||
      dock.contains(target)
    )
      return;
    requestAnimationFrame(() => {
      if (document.activeElement !== target) return;
      const bounds = target.getBoundingClientRect();
      const panel = dock.getBoundingClientRect();
      const overlap = bounds.bottom + 8 - panel.top;
      if (
        overlap > 0 &&
        bounds.right + 8 > panel.left &&
        bounds.left - 8 < panel.right
      ) {
        window.scrollBy(0, overlap);
      }
    });
  });
}

if (entryLink && nav?.currentEntry) {
  entryLink.addEventListener("click", (event) => {
    if (!sameTab(event) || entryLink.target) return;
    const agent: AgentPosition = { scrollY };
    nav.updateCurrentEntry({
      state: { ...nav.currentEntry?.getState(), agent },
    });
  });
  window.addEventListener("pageshow", () => {
    const current = nav.currentEntry;
    if (!current) return;
    const saved: AgentPosition | undefined = current.getState()?.agent;
    const next = nav.entries()[current.index + 1];
    if (!saved || next?.url !== entryLink.href) return;
    requestAnimationFrame(() => {
      entryLink.focus({ preventScroll: true });
      scrollTo(0, saved.scrollY);
    });
  });
}

if (returnLink && nav?.currentEntry) {
  const routes: string[] = JSON.parse(returnLink.dataset.agentReturn!);
  const previousEntry = () => {
    const entries = nav.entries();
    const current = nav.currentEntry!.index;
    let index = current - 1;
    // The skip link can add fragment navigations inside the document.
    while (
      index >= 0 &&
      entries[index].url?.split("#")[0] === location.origin + "/agent/"
    )
      index--;
    const previous = entries[index];
    if (!previous?.url || !previous.getState()?.agent) return;
    const url = new URL(previous.url);
    if (
      url.origin === location.origin &&
      routes.includes(url.pathname) &&
      document.referrer === previous.url.split("#")[0]
    )
      return previous;
  };
  const previous = previousEntry();
  if (previous?.url) returnLink.href = previous.url;
  returnLink.addEventListener("click", (event) => {
    if (!sameTab(event)) return;
    const previous = previousEntry();
    if (!previous) return;
    event.preventDefault();
    history.go(previous.index - nav.currentEntry!.index);
  });
}
