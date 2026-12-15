import { euroCurto, mesCurto } from '@/lib/formato'

interface Mes { mes: number; pago: number; pendente: number; despesas: number }

/* Barras empilhadas (recebido + pendente) por mês, em SVG puro: zero
   JavaScript no browser. As despesas aparecem como traço por baixo. */
export default function GraficoMensal({ meses }: { meses: Mes[] }) {
  const L = 720, A = 220, topo = 16, base = 186
  const max = Math.max(1, ...meses.map((m) => m.pago + m.pendente), ...meses.map((m) => m.despesas))
  const passo = niceStep(max)
  const teto = Math.ceil(max / passo) * passo
  const y = (v: number) => base - (v / teto) * (base - topo)
  const col = L / 12
  const larg = Math.min(34, col * 0.58)
  const marcas = Array.from({ length: Math.round(teto / passo) + 1 }, (_, i) => i * passo)

  return (
    <figure className="grafico" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label="Faturação por mês, sem IVA">
        {marcas.map((v) => (
          <g key={v}>
            <line x1={0} x2={L} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#121211' : '#e6e2d9'} strokeWidth={1} />
            {v > 0 && (
              <text x={L} y={y(v) - 4} textAnchor="end" fontSize={11} fill="#8b8880" className="num">
                {euroCurto(v)}
              </text>
            )}
          </g>
        ))}
        {meses.map((m, i) => {
          const cx = i * col + col / 2
          const x = cx - larg / 2
          const hPago = base - y(m.pago)
          const hPend = base - y(m.pendente)
          const total = m.pago + m.pendente
          return (
            <g key={m.mes}>
              <title>{`${mesCurto(m.mes)}: ${euroCurto(m.pago)} recebido, ${euroCurto(m.pendente)} pendente, ${euroCurto(m.despesas)} despesas`}</title>
              {hPago > 0 && <rect x={x} y={base - hPago} width={larg} height={hPago} fill="#74c247" />}
              {hPend > 0 && <rect x={x} y={base - hPago - hPend} width={larg} height={hPend} fill="#e8c98c" />}
              {total > 0 && (
                <text x={cx} y={base - hPago - hPend - 6} textAnchor="middle" fontSize={11} fontWeight={650} fill="#121211" className="num">
                  {compacto(total)}
                </text>
              )}
              {m.despesas > 0 && <rect x={x} y={base + 4} width={larg} height={Math.max(2, ((m.despesas / teto) * (base - topo)) / 4)} fill="#121211" />}
              <text x={cx} y={A - 4} textAnchor="middle" fontSize={12} fill="#5c5a55">
                {mesCurto(m.mes)}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption className="legenda">
        <span><i style={{ background: '#74c247' }} />Recebido</span>
        <span><i style={{ background: '#e8c98c' }} />Por receber</span>
        <span><i style={{ background: '#121211' }} />Despesas (escala ¼)</span>
      </figcaption>
    </figure>
  )
}

function niceStep(max: number) {
  const bruto = max / 4
  const p = Math.pow(10, Math.floor(Math.log10(bruto)))
  const f = bruto / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p
}

function compacto(v: number) {
  return v >= 1000 ? `${(v / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}k` : Math.round(v).toString()
}
