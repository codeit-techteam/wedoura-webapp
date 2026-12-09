/** Compact public counts (likes, etc.). No invented precision. */
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  const rounded = Math.round(n / 100) / 10;
  return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}k`;
}
