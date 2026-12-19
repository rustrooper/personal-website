// Все восемь карточек остаются на месте во время обоих переходов.
export function bindPalette(button, setOpen) {
  const deck = button.closest(".theme-deck");
  const samples = document.getElementById(button.getAttribute("aria-controls"));
  const cards = [...samples.children];
  const hover = matchMedia("(any-hover: hover)");

  function stack() {
    const current = cards.findIndex(card => card.querySelector("input").checked);
    cards.forEach((card, index) => {
      card.dataset.depth = (index - current + cards.length) % cards.length;
    });
  }
  // Дождаться применения палитры из URL в конкретном варианте.
  queueMicrotask(stack);
  samples.addEventListener("change", stack);

  deck.addEventListener("pointerenter", event => {
    if (hover.matches && event.pointerType === "mouse" && !event.buttons && samples.inert) {
      setOpen(true);
    }
  });
  deck.addEventListener("pointerleave", event => {
    if (hover.matches && event.pointerType === "mouse" && !samples.inert && !samples.querySelector(":focus-visible")) {
      setOpen(false);
    }
  });

  button.addEventListener("click", event => {
    const keyboard = event.detail === 0;
    const open = samples.inert || (hover.matches && event.pointerType === "mouse");
    setOpen(open);
    if (open && keyboard) samples.querySelector(":checked").focus({ preventScroll: true });
  });
}
