/** Format a number as Korean Won */
export function formatPrice(n: number): string {
  return '₩' + new Intl.NumberFormat('ko-KR').format(Math.round(n))
}

/** Return Tailwind colour classes based on whether a diff is positive, negative, or zero */
export function diffColour(diff: number) {
  if (diff > 0) return 'text-emerald-600'
  if (diff < 0) return 'text-rose-500'
  return 'text-slate-400'
}

/** Return a sign-prefixed price string for a difference value */
export function formatDiff(diff: number): string {
  const abs = formatPrice(Math.abs(diff))
  if (diff > 0) return `+${abs}`
  if (diff < 0) return `-${abs}`
  return abs
}
