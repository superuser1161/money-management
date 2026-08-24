/** Read chart palette from CSS tokens so colors follow the active theme. */
export function getChartColors(): string[] {
  if (typeof document === 'undefined') {
    return ['#c62828', '#2563eb', '#2f6b3a', '#c27803', '#475569', '#be123c']
  }
  const styles = getComputedStyle(document.documentElement)
  const accent = styles.getPropertyValue('--accent').trim() || '#c62828'
  const income = styles.getPropertyValue('--income').trim() || '#2f6b3a'
  const expense = styles.getPropertyValue('--expense').trim() || '#b91c1c'
  const ink = styles.getPropertyValue('--ink-soft').trim() || '#8a7074'
  const warn = styles.getPropertyValue('--accent').trim() || '#c27803'
  const surface2 = styles.getPropertyValue('--surface-2').trim() || '#3f2a2e'

  return [accent, expense, income, warn, ink, surface2, accent, expense]
}
