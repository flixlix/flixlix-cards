export const isAboveTolerance = (value: number | null, tolerance: number): boolean =>
  value !== null && value !== 0 && Math.abs(value) >= tolerance;

export const adjustZeroTolerance = (
  value: number | null,
  tolerance: number | undefined
): number => {
  if (value === null) {
    return 0;
  }
  return isAboveTolerance(value, tolerance ?? 0) ? value : 0;
};
