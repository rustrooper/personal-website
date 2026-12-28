export {};

const copy = document.querySelector<HTMLButtonElement>("[data-copy-markdown]");
const status = document.querySelector<HTMLElement>(".agent-status");
if (copy && status) {
  copy.hidden = false;
  const label = copy.textContent;
  let pending = false;
  let reset: number | undefined;
  const clearFeedback = () => {
    copy.textContent = label;
    delete copy.dataset.copied;
    status.textContent = "";
  };
  copy.addEventListener("click", async () => {
    if (pending) return;
    pending = true;
    window.clearTimeout(reset);
    clearFeedback();
    status.classList.add("sr-only");
    try {
      // https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
      await navigator.clipboard.writeText(copy.dataset.copyMarkdown!);
      copy.textContent = "Copied";
      copy.dataset.copied = "";
      status.textContent = "Портфолио скопировано";
      reset = window.setTimeout(clearFeedback, 2000);
    } catch {
      status.classList.remove("sr-only");
      status.textContent =
        "Не удалось скопировать текст. Выделите его вручную.";
    } finally {
      pending = false;
    }
  });
}
