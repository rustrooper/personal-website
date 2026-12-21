import { afterEach, expect, test, vi } from "vitest";
import { observeMotion } from "../../src/scripts/motion/lifecycle";

afterEach(() => vi.unstubAllGlobals());

test("observes motion and visibility once across five page restores", () => {
  const page = new EventTarget();
  const document = Object.assign(new EventTarget(), { hidden: false });
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("window", page);
  vi.stubGlobal("document", document);
  vi.stubGlobal("matchMedia", () => media);

  const update = vi.fn();
  observeMotion(update);
  expect(update).toHaveBeenLastCalledWith({ active: true, reduced: false });

  for (let count = 0; count < 5; count++) {
    update.mockClear();
    page.dispatchEvent(new Event("pagehide"));
    expect(update).toHaveBeenCalledExactlyOnceWith({
      active: false,
      reduced: false,
    });
    update.mockClear();
    media.dispatchEvent(new Event("change"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(update).not.toHaveBeenCalled();

    page.dispatchEvent(new Event("pageshow"));
    page.dispatchEvent(new Event("pageshow"));
    expect(update).toHaveBeenCalledExactlyOnceWith({
      active: true,
      reduced: false,
    });
  }

  update.mockClear();
  media.matches = true;
  media.dispatchEvent(new Event("change"));
  expect(update).toHaveBeenCalledExactlyOnceWith({
    active: true,
    reduced: true,
  });
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  expect(update).toHaveBeenLastCalledWith({ active: false, reduced: true });
  update.mockClear();
  document.dispatchEvent(new Event("visibilitychange"));
  media.dispatchEvent(new Event("change"));
  expect(update).not.toHaveBeenCalled();
});
