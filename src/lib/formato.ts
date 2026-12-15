/* O pt-PT do Intl usa espaço nos milhares e não agrupa 4 algarismos
   (4105,00 €). As notas e faturas usam ponto — 4.105,00 € — que é
   exatamente o formato de-DE. */
const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const eurCurto = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export const euro = (n: number | null | undefined) => (n === null || n === undefined ? '—' : eur.format(n))
export const euroCurto = (n: number) => eurCurto.format(n)

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const mesCurto = (m: number) => MESES_CURTOS[m]

export function dataPt(iso: string | null | undefined): string {
  if (!iso) return '—'
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

export function diasAte(iso: string, hoje = new Date()): number {
  const alvo = new Date(iso + 'T00:00:00')
  const h = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  return Math.round((alvo.getTime() - h.getTime()) / 86_400_000)
}

export const hojeIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const nifBonito = (nif: string | null) => (nif && nif.length === 9 ? `${nif.slice(0, 3)} ${nif.slice(3, 6)} ${nif.slice(6)}` : nif ?? '—')
