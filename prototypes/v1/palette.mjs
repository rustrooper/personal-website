// Разметка стопки общая, у каждого макета свои цвета и ключи палитры.
export function palette(values, attribute = "tone") {
  const chips = values.map((value, slot) => {
    const name = slot ? `Палитра ${slot + 1}` : "Базовая";
    return `<label class="theme-chip" data-${attribute}="${value}" style="--slot:${slot}">
      <input type="radio" name="palette" aria-label="${name}" value="${value}" ${slot ? "" : "checked"}>
    </label>`;
  });
  return `<div class="theme-deck">
    <button type="button" data-palette-toggle aria-controls="samples" aria-expanded="false"
      aria-label="Выбрать палитру"></button>
    <div id="samples" data-palette-samples role="group" aria-label="Выбрать палитру" inert>
      ${chips.join("")}
    </div>
  </div>`;
}
