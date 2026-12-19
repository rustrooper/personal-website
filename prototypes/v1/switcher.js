const root = document.documentElement;
const preview = document.querySelector("#preview");
const panel = document.querySelector("#prototype");
const current = new URL(location.href);
const variants = ["A", "B", "C"];
const controls = { menu: "[data-menu-toggle]", palette: "[data-palette-toggle]" };

function changeVariant(step) {
  const index = variants.indexOf(root.dataset.variant);
  current.searchParams.set("variant", variants[(index + step + variants.length) % variants.length]);
  current.searchParams.delete("tone");
  if (preview.querySelector('[aria-label="Продолжить анимацию"]')) {
    current.searchParams.set("pause", "1");
  }
  const open = Object.keys(controls).find((key) =>
    document.querySelector(controls[key])?.getAttribute("aria-expanded") === "true"
  );
  if (open) current.searchParams.set("open", open);

  // Сопоставляем положение внутри экрана, даже если длина текста изменилась.
  const range = preview.scrollHeight - preview.clientHeight;
  const ratio = range > 0 ? preview.scrollTop / range : 0;
  if (ratio > 0) current.searchParams.set("scroll", Math.round(ratio * 1000));
  const focus = document.activeElement.id;
  if (["proto-prev", "proto-next"].includes(focus)) current.searchParams.set("control", focus);
  location.replace(current);
}

function togglePanel() {
  const hide = !root.dataset.panel;
  root.dataset.panel = hide ? "hide" : "";
  for (const link of [current, ...preview.querySelectorAll("a[href]")]) {
    const target = new URL(link.href);
    if (target.origin !== location.origin || target.pathname === "/portfolio.md") continue;
    if (hide) target.searchParams.set("panel", "hide");
    else target.searchParams.delete("panel");
    link.href = target.href;
  }
  history.replaceState(history.state, "", current);
  panel.querySelector(hide ? "#proto-show" : "#proto-hide").focus({ preventScroll: true });
}

panel.querySelector("#proto-prev").onclick = () => changeVariant(-1);
panel.querySelector("#proto-next").onclick = () => changeVariant(1);
panel.querySelector("#proto-show").onclick = panel.querySelector("#proto-hide").onclick = togglePanel;
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
    event.target.isContentEditable || event.target.closest("input,textarea,select,[role=slider],[role=radio]")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    if (!event.repeat) changeVariant(event.key === "ArrowRight" ? 1 : -1);
  } else if (event.code === "KeyH" && !event.repeat) {
    togglePanel();
  } else if (["End", "Home", "PageUp", "PageDown"].includes(event.key) &&
    !preview.contains(event.target)) {
    preview.focus({ preventScroll: true });
  }
});

const params = current.searchParams;
if (params.get("pause") === "1") {
  const pause = preview.querySelector('[aria-label="Остановить анимацию"]');
  if (pause && !pause.hidden) pause.click();
  params.delete("pause");
  history.replaceState(history.state, "", current);
}
const open = params.get("open");
const control = params.get("control");
const scroll = Number(params.get("scroll"));
if (open || control || scroll) {
  for (const key of ["open", "control", "scroll"]) params.delete(key);
  history.replaceState(null, "", current);
  if (["menu", "palette"].includes(open)) {
    const toggle = document.querySelector(controls[open]);
    if (toggle?.offsetWidth) toggle.click();
  }
  if (["proto-prev", "proto-next"].includes(control) && !open) {
    document.getElementById(control).focus({ preventScroll: true });
  }
  if (scroll > 0) {
    requestAnimationFrame(() => {
      preview.scrollTop = (preview.scrollHeight - preview.clientHeight) * scroll / 1000;
    });
  }
}

preview.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || link.origin !== location.origin || event.defaultPrevented ||
    event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
  if (link.matches("[data-return]")) {
    const entries = window.navigation?.entries();
    const previous = entries?.[window.navigation.currentEntry.index - 1];
    if (!previous?.url) return;
    const url = new URL(previous.url);
    const previousVariant = url.searchParams.get("variant") || "A";
    if (url.origin === location.origin && url.pathname === link.pathname &&
      previousVariant === root.dataset.variant && url.searchParams.get("panel") === params.get("panel")) {
      event.preventDefault();
      history.back();
    }
  } else if (link.id === "agent-link" || link.id.startsWith("project-")) {
    history.replaceState({ top: preview.scrollTop, focus: link.id }, "", location.href);
  }
});

window.addEventListener("pageshow", () => {
  if (!history.state?.focus) return;
  const target = document.getElementById(history.state.focus);
  target?.focus({ preventScroll: true });
  preview.scrollTop = history.state.top;
});

const copy = preview.querySelector("[data-copy]");
if (copy) {
  copy.hidden = false;
  const status = preview.querySelector("[data-status]");
  copy.onclick = async () => {
    try {
      const file = await fetch("/portfolio.md");
      if (!file.ok) throw new Error();
      await navigator.clipboard.writeText(await file.text());
      status.textContent = "Портфолио скопировано";
    } catch {
      status.textContent = "Не удалось скопировать текст. Выделите его вручную или скачайте файл.";
    }
  };
}
