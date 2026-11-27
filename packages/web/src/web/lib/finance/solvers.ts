/** Smallest successful integer on a bounded monotone search, or null. */
export function minimumPassing(maximum: number, works: (value: number) => boolean): number | null {
  if (works(0)) return 0;
  if (!works(maximum)) return null;
  let low = 0,
    high = maximum;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (works(mid)) high = mid;
    else low = mid;
  }
  return high;
}
