export {};

const copy = document.querySelector<HTMLButtonElement>("[data-copy-markdown]");
const status = document.querySelector<HTMLElement>(".agent-status");
if (copy && status) {
  copy.hidden = false;
  let pending = false;
  copy.addEventListener("click", async () => {
    if (pending) return;
    pending = true;
    status.textContent = "";
    try {
      // https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
      await navigator.clipboard.writeText(copy.dataset.copyMarkdown!);
      status.textContent = "Портфолио скопировано";
    } catch {
      status.textContent =
        "Не удалось скопировать текст. Выделите его вручную или скачайте файл.";
    } finally {
      pending = false;
    }
  });
}
