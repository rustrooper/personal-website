export {};

const row = document.querySelector<HTMLElement>("#contacts .email");
const button = row?.querySelector("button");
const status = row?.querySelector('[role="status"]');
const email = row?.querySelector(".address")?.textContent;

if (
  row &&
  button &&
  status &&
  email &&
  typeof navigator.clipboard?.writeText === "function"
) {
  button.hidden = false;
  let reset: number | undefined;
  button.addEventListener("click", async () => {
    if (row.dataset.state === "pending") return;
    window.clearTimeout(reset);
    row.dataset.state = "pending";
    status.textContent = "";
    try {
      // https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
      await navigator.clipboard.writeText(email);
      row.dataset.state = "copied";
      status.textContent = "Скопировано";
    } catch {
      delete row.dataset.state;
      status.textContent = "Скопируйте вручную";
    }
    reset = window.setTimeout(() => {
      delete row.dataset.state;
      status.textContent = "";
    }, 2000);
  });
}
