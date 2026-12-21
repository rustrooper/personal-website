export function getExitProgress(top: number, height: number): number {
  if (height <= 0) return 0;
  const fraction = -top / height;
  return Math.min(1, Math.max(0, (fraction - 0.7) / 0.3));
}
