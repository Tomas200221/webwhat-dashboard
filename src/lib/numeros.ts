/* "2.350,00" · "2350,5" · "2350.50" · 2350.5 → 2350.5 */
export function lerNumero(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : null
  let s = String(v).replace(/[\s€ ]/g, '').replace('−', '-')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  const n = Number(s)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null
}

/* Para mostrar num campo: 540.5 → "540,50" (o lerNumero lê de volta). */
export const paraCampo = (n: number | null | undefined) => (n === null || n === undefined ? '' : Number.isInteger(n) && Math.abs(n) < 100 ? String(n) : n.toFixed(2).replace('.', ','))
