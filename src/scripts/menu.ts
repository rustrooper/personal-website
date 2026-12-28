// https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
const button = document.querySelector<HTMLButtonElement>(
  'button[aria-controls="menu"]',
);
if (button) {
  const nav = button.closest("nav")!;
  const label = button.textContent.trim();
  function setOpen(toggle: HTMLButtonElement, open: boolean) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      (open ? "Закрыть" : "Открыть") + " меню — " + label,
    );
  }
  button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") !== "true";
    if (open) document.dispatchEvent(new Event("menu-open"));
    setOpen(button, open);
    if (!open) button.focus();
  });
  const closeOutside = (event: Event) => {
    if (
      button.getAttribute("aria-expanded") === "true" &&
      event.target instanceof Node &&
      !nav.contains(event.target)
    )
      setOpen(button, false);
  };
  document.addEventListener("pointerdown", closeOutside);
  document.addEventListener("focusin", closeOutside);
  document.addEventListener("palette-open", () => {
    if (document.querySelector("#menu :focus")) button.focus();
    setOpen(button, false);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      button.getAttribute("aria-expanded") === "true"
    ) {
      setOpen(button, false);
      button.focus();
    }
  });
  matchMedia("(width >= 768px)").addEventListener("change", () =>
    setOpen(button, false),
  );
  button.hidden = false;
}
