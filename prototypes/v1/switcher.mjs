export const variants = new Map([
  ["A", "Reference"], ["B", "Editorial"], ["C", "Experimental"],
]);

export function switcher(key) {
  function control(id, name, path) {
    return `<button id="proto-${id}" type="button" aria-label="${name}" title="${name}">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none"
        stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="${path}"/>
      </svg>
    </button>`;
  }
  return `<nav id="prototype" aria-label="Сравнение прототипов">
    ${control("prev", "Предыдущий вариант (←)", "M16 10H4m5-5-5 5 5 5")}
    <span aria-current="true"><b>${key}</b> ${variants.get(key)}</span>
    ${control("next", "Следующий вариант (→)", "M4 10h12m-5-5 5 5-5 5")}
    ${control("hide", "Скрыть панель (H)", "M5 8l5 5 5-5")}
    ${control("show", "Показать панель (H)", "M5 12l5-5 5 5")}
  </nav>`;
}
