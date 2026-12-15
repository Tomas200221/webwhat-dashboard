'use client'

/* Gráfico principal da visão geral: faturação do ano (área verde com
   brilho) e despesas (linha tracejada). Dois modos — por mês ou
   acumulado — e uma dica com os valores ao passar o dedo/rato. */

import { useMemo, useState } from 'react'
import { caminhoSuave } from './curvas'

interface Mes { mes: number; pago: number; pendente: number; despesas: number }

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export default function GraficoArea({ meses }: { meses: Mes[] }) {
  const [modo, setModo] = useState<'mes' | 'acumulado'>('acumulado')
  const [sobre, setSobre] = useState<number | null>(null)

  const L = 760, A = 250, topo = 18, base = 214, esq = 8, dir = 8
  const serie = useMemo(() => {
    let acF = 0, acD = 0, acP = 0
    return meses.map((m) => {
      const fat = m.pago + m.pendente
      acF += fat; acD += m.despesas; acP += m.pago
      return modo === 'acumulado'
        ? { fat: acF, desp: acD, pago: acP, pend: acF - acP }
        : { fat, desp: m.despesas, pago: m.pago, pend: m.pendente }
    })
  }, [meses, modo])

  const max = Math.max(1, ...serie.map((s) => Math.max(s.fat, s.desp)))
  const passo = niceStep(max)
  const teto = Math.ceil(max / passo) * passo
  const x = (i: number) => esq + (i / 11) * (L - esq - dir)
  const y = (v: number) => base - (v / teto) * (base - topo)

  const ptsF = serie.map((s, i): [number, number] => [x(i), y(s.fat)])
  const ptsD = serie.map((s, i): [number, number] => [x(i), y(s.desp)])
  const linhaF = caminhoSuave(ptsF)
  const linhaD = caminhoSuave(ptsD)
  const temDespesas = serie.some((s) => s.desp > 0)
  const marcas = Array.from({ length: Math.round(teto / passo) + 1 }, (_, i) => i * passo)
  const s = sobre !== null ? serie[sobre] : null

  return (
    <div className="pilha" style={{ gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="legenda-g">
          <span><i style={{ background: 'var(--verde)' }} />Faturado</span>
          {temDespesas && <span><i style={{ background: '#e8a33d' }} />Despesas</span>}
        </div>
        <div className="segmentos escuros" role="group" aria-label="Modo do gráfico">
          <button type="button" aria-pressed={modo === 'acumulado'} onClick={() => setModo('acumulado')}>Acumulado</button>
          <button type="button" aria-pressed={modo === 'mes'} onClick={() => setModo('mes')}>Por mês</button>
        </div>
      </div>

      <div className="grafico" onMouseLeave={() => setSobre(null)}>
        <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Faturação ${modo === 'acumulado' ? 'acumulada' : 'por mês'}, sem IVA`} key={modo}>
          <defs>
            <linearGradient id="ga-f" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#74c247" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#74c247" stopOpacity="0" />
            </linearGradient>
          </defs>
          {marcas.map((v) => (
            <g key={v}>
              {v > 0 && <line x1={esq} x2={L - dir} y1={y(v)} y2={y(v)} stroke="rgb(255 255 255 / 0.05)" strokeDasharray="2 6" />}
              {v > 0 && <text x={L - dir} y={y(v) - 6} textAnchor="end" className="eixo">{eur.format(v)}</text>}
            </g>
          ))}
          <path className="area-g" d={`${linhaF} L${x(11)},${base} L${x(0)},${base} Z`} fill="url(#ga-f)" />
          <path className="linha-g" d={linhaF} pathLength={1} />
          {temDespesas && <path className="linha-d area-g" d={linhaD} />}

          {sobre !== null && (
            <g>
              <line className="guia" x1={x(sobre)} x2={x(sobre)} y1={topo - 6} y2={base} />
              <circle className="ponto-g" cx={x(sobre)} cy={y(serie[sobre].fat)} r={6} />
            </g>
          )}

          {MESES.map((m, i) => (
            <text key={m} x={x(i)} y={A - 6} textAnchor={i === 0 ? 'start' : i === 11 ? 'end' : 'middle'} className={`eixo${sobre === i ? ' ativo' : ''}`}>{m}</text>
          ))}

          {/* zonas de toque, uma por mês */}
          {MESES.map((m, i) => (
            <rect
              key={`z-${m}`}
              className="zona-hover"
              x={i === 0 ? 0 : x(i) - (L - esq - dir) / 22}
              y={0}
              width={(L - esq - dir) / 11}
              height={A}
              onMouseEnter={() => setSobre(i)}
              onTouchStart={() => setSobre(i)}
              onFocus={() => setSobre(i)}
              tabIndex={0}
              aria-label={`${MESES_LONGOS[i]}: ${eur.format(serie[i].fat)} faturado`}
            />
          ))}
        </svg>

        {s && sobre !== null && (
          <div className="dica-g" style={{ left: `clamp(80px, ${(x(sobre) / L) * 100}%, calc(100% - 80px))` }}>
            <b>{MESES_LONGOS[sobre]}{modo === 'acumulado' ? ' (acumulado)' : ''}</b>
            <div><span><i style={{ background: 'var(--verde)' }} />Faturado</span><span>{eur.format(s.fat)}</span></div>
            <div><span><i style={{ background: 'var(--verde-2)' }} />Recebido</span><span>{eur.format(s.pago)}</span></div>
            {s.pend > 0 && <div><span><i style={{ background: '#e8c98c' }} />Por receber</span><span>{eur.format(s.pend)}</span></div>}
            {s.desp > 0 && <div><span><i style={{ background: '#e8a33d' }} />Despesas</span><span>{eur.format(s.desp)}</span></div>}
          </div>
        )}
      </div>
    </div>
  )
}

function niceStep(max: number) {
  const bruto = max / 4
  const p = Math.pow(10, Math.floor(Math.log10(bruto)))
  const f = bruto / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p
}
