/* Anel de progresso em SVG; enche-se ao abrir a página (CSS). */
export default function Anel({ pct, tamanho = 64, espessura = 7, cor = 'var(--verde)', fundo = 'var(--folha-2)', i = 0, children }: { pct: number; tamanho?: number; espessura?: number; cor?: string; fundo?: string; i?: number; children?: React.ReactNode }) {
  const r = (tamanho - espessura) / 2
  const v = Math.max(0, Math.min(100, pct * 100))
  return (
    <div style={{ position: 'relative', width: tamanho, height: tamanho }} className="anel">
      <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
        <circle cx={tamanho / 2} cy={tamanho / 2} r={r} stroke={fundo} strokeWidth={espessura} fill="none" />
        {v > 0 && (
          <circle className="anel-valor" cx={tamanho / 2} cy={tamanho / 2} r={r} stroke={cor} strokeWidth={espessura} pathLength={100}
            style={{ ['--v' as string]: v, ['--i' as string]: i } as React.CSSProperties} fill="none" strokeLinecap="round" />
        )}
      </svg>
      {children && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontWeight: 750, fontSize: tamanho > 70 ? 16 : 13, fontVariantNumeric: 'tabular-nums' }}>{children}</div>}
    </div>
  )
}
