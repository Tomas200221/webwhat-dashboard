import { caminhoSuave } from './curvas'

/* Mini-gráfico no fundo dos cartões: acumulado do ano, mês a mês. */
export default function Spark({ valores, cor = 'var(--verde)', id }: { valores: number[]; cor?: string; id: string }) {
  const L = 300, A = 60
  const max = Math.max(1, ...valores)
  const pts = valores.map((v, i): [number, number] => [(i / (valores.length - 1)) * L, A - 6 - (v / max) * (A - 14)])
  const linha = caminhoSuave(pts)
  return (
    <div className="spark grafico" aria-hidden="true">
      <svg viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`sg-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={cor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={cor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="area-g" d={`${linha} L${L},${A} L0,${A} Z`} fill={`url(#sg-${id})`} />
        <path d={linha} fill="none" stroke={cor} strokeWidth={2} vectorEffect="non-scaling-stroke" pathLength={1} className="linha-g" style={{ filter: 'none', stroke: cor }} />
      </svg>
    </div>
  )
}
