'use client'
import { useEffect, useRef, useState } from 'react'

/* Número que conta até ao valor quando a página abre (uma vez).
   Com "reduzir movimento" ligado mostra logo o valor final. */
const fmtEuro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtInt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

export default function Numero({ valor, formato = 'euro', duracao = 1100, atraso = 0 }: { valor: number; formato?: 'euro' | 'inteiro' | 'pct'; duracao?: number; atraso?: number }) {
  const [v, setV] = useState(valor)
  const feito = useRef(false)

  useEffect(() => {
    if (feito.current) { setV(valor); return }
    feito.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || valor === 0) return
    let raf = 0
    let inicio = 0
    setV(0)
    const passo = (t: number) => {
      if (!inicio) inicio = t + atraso
      const p = Math.min(1, Math.max(0, (t - inicio) / duracao))
      const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p) // ease-out expo
      setV(valor * e)
      if (p < 1) raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [valor, duracao, atraso])

  const txt = formato === 'euro' ? fmtEuro.format(v) : formato === 'pct' ? `${Math.round(v)}%` : fmtInt.format(Math.round(v))
  return <span className="num">{txt}</span>
}
