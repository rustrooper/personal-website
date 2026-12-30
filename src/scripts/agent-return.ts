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

// https://www.w3.org/WAI/ARIA/apg/patterns/switch/
// Keep native links until the Space key handler is available.
const toggle = entryLink ?? returnLink;
if (toggle) {
  toggle.setAttribute("role", "switch");
  toggle.setAttribute("aria-checked", String(toggle === returnLink));
  toggle.addEventListener("keydown", (event) => {
    if (event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) toggle.click();
  });
}

const dock = toggle?.closest(".agent-dock");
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
      if (document.activeElement !== target || !dock.getClientRects().length)
        return;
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

if (toggle && nav?.currentEntry) {
  toggle.addEventListener("click", (event) => {
    if (!sameTab(event) || toggle.target) return;
    const mouseEntry =
      event instanceof PointerEvent && event.pointerType === "mouse";
    nav.updateCurrentEntry({
      state: {
        ...nav.currentEntry?.getState(),
        mouseEntry,
        ...(entryLink && { agent: { scrollY } }),
      },
    });
  });
}

if (entryLink && nav?.currentEntry) {
  window.addEventListener("pageshow", () => {
    // Reload keeps the saved position and forward entries from the last visit.
    const activation = nav.activation;
    if (
      activation?.navigationType !== "traverse" ||
      activation.from?.url?.split("#")[0] !== entryLink.href
    )
      return;
    const current = nav.currentEntry;
    if (!current) return;
    const saved: AgentPosition | undefined = current.getState()?.agent;
    const next = nav.entries()[current.index + 1];
    if (!saved || next?.url !== entryLink.href) return;
    requestAnimationFrame(() => {
      if (entryLink.getClientRects().length) {
        // A restored document can treat scripted focus as keyboard input.
        if (activation.from?.getState()?.mouseEntry) {
          entryLink.dataset.mouseFocus = "";
          entryLink.addEventListener(
            "blur",
            () => delete entryLink.dataset.mouseFocus,
            { once: true },
          );
        }
        entryLink.focus({ preventScroll: true });
      }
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
