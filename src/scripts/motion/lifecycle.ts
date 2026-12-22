interface MotionState {
  reduced: boolean;
  active: boolean;
}

export function observeMotion(
  update: (state: MotionState) => void,
  { respectReducedMotion = true } = {},
) {
  // https://web.dev/articles/bfcache
  const preference = respectReducedMotion
    ? matchMedia("(prefers-reduced-motion: reduce)")
    : undefined;
  let mounted = false;
  let previous: MotionState | undefined;

  function refresh() {
    const state = {
      reduced: preference?.matches ?? false,
      active: mounted && !document.hidden,
    };
    if (previous?.active === state.active && previous.reduced === state.reduced)
      return;
    previous = state;
    update(state);
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    preference?.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();
  }

  function unmount() {
    if (!mounted) return;
    mounted = false;
    preference?.removeEventListener("change", refresh);
    document.removeEventListener("visibilitychange", refresh);
    refresh();
  }

  window.addEventListener("pageshow", mount);
  window.addEventListener("pagehide", unmount);
  mount();
}
