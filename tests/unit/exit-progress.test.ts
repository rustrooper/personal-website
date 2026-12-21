import { expect, test } from "vitest";
import { getExitProgress } from "../../src/lib/motion/exit-progress";

test.each([
  [0, 100, 0],
  [-70, 100, 0],
  [-85, 100, 0.5],
  [-100, 100, 1],
  [-150, 100, 1],
  [-85, 0, 0],
])("exit progress at %s / %s", (top, height, expected) => {
  expect(getExitProgress(top, height)).toBeCloseTo(expected);
});
