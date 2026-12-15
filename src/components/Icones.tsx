/* Ícones do menu: SVG próprios, traço 1.75, mesmo tamanho ótico. */
type P = { className?: string }
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }

export const IcoPainel = (p: P) => (
  <svg {...base} {...p}><rect x="3.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" stroke="none" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" stroke="none" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" fill="currentColor" stroke="none" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" fill="currentColor" stroke="none" /></svg>
)
export const IcoCarregar = (p: P) => (
  <svg {...base} {...p}><path d="M12 15V4m0 0l-4.5 4.5M12 4l4.5 4.5" /><path d="M4 14.5V18a2.5 2.5 0 002.5 2.5h11A2.5 2.5 0 0020 18v-3.5" /></svg>
)
export const IcoDocumentos = (p: P) => (
  <svg {...base} {...p}><path d="M14 3.5H7.5a2 2 0 00-2 2v13a2 2 0 002 2h9a2 2 0 002-2V8L14 3.5z" /><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4" /></svg>
)
export const IcoReceber = (p: P) => (
  <svg {...base} {...p}><rect x="2.5" y="5.5" width="19" height="13" rx="2.5" /><path d="M2.5 10h19M6.5 14.5h3" /></svg>
)
export const IcoOrcamentos = (p: P) => (
  <svg {...base} {...p}><rect x="5" y="4.5" width="14" height="16" rx="2" /><path d="M9 4.5V3.5h6v1M9 11l2 2 4-4M9 16.5h6" /></svg>
)
export const IcoDespesas = (p: P) => (
  <svg {...base} {...p}><path d="M6 3.5h12v17l-2.5-1.5L13 20.5l-2-1.5-2 1.5-2.5-1.5L6 20.5v-17z" /><path d="M9.5 8.5h5M9.5 12h5" /></svg>
)
export const IcoProjetos = (p: P) => (
  <svg {...base} {...p}><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M8.5 7V5.5a2 2 0 012-2h3a2 2 0 012 2V7M3 12.5h18" /></svg>
)
export const IcoClientes = (p: P) => (
  <svg {...base} {...p}><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" /><path d="M16 5.2a3.3 3.3 0 010 6.6M18.2 14.8c1.8.8 3 2.6 3.3 5.2" /></svg>
)
export const IcoSair = (p: P) => (
  <svg {...base} {...p}><path d="M14.5 4.5h3a2 2 0 012 2v11a2 2 0 01-2 2h-3" /><path d="M10 16.5L5.5 12 10 7.5M5.5 12H15" /></svg>
)
export const IcoRecolher = (p: P) => (
  <svg {...base} {...p}><rect x="3.5" y="4" width="17" height="16" rx="3" /><path d="M9.5 4v16M15.5 10l-2 2 2 2" /></svg>
)
export const IcoTendencia = (p: P) => (
  <svg {...base} {...p}><path d="M3.5 16.5l5.5-5.5 4 4 7.5-7.5" /><path d="M15 7.5h5.5V13" /></svg>
)
export const IcoAmpulheta = (p: P) => (
  <svg {...base} {...p}><path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5" /></svg>
)
export const IcoRenovar = (p: P) => (
  <svg {...base} {...p}><path d="M20 11.5A8 8 0 006.3 6.3L4 8.5M4 12.5a8 8 0 0013.7 5.2L20 15.5" /><path d="M4 4v4.5h4.5M20 20v-4.5h-4.5" /></svg>
)
export const IcoImposto = (p: P) => (
  <svg {...base} {...p}><path d="M4 9.5L12 4l8 5.5M5.5 10v7M10 10v7M14 10v7M18.5 10v7M3.5 20h17" /></svg>
)
export const IcoAviso = (p: P) => (
  <svg {...base} {...p}><path d="M12 4l9 15.5H3L12 4z" /><path d="M12 10v4M12 17h.01" /></svg>
)
export const IcoCheck = (p: P) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="8.5" /><path d="M8.5 12.2l2.4 2.4 4.6-4.8" /></svg>
)
export const IcoSeta = (p: P) => (
  <svg {...base} {...p}><path d="M9 6l6 6-6 6" /></svg>
)
export const IcoMais = (p: P) => (
  <svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>
)
export const IcoVoltar = (p: P) => (
  <svg {...base} {...p}><path d="M15 6l-6 6 6 6" /></svg>
)
