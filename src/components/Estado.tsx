import { NOME_ESTADO, type Documento } from '@/lib/tipos'
import { diasAte } from '@/lib/formato'

export function emAtraso(d: Documento) {
  if (d.estado !== 'pendente' || d.tipo === 'orcamento' || d.tipo === 'despesa') return false
  return d.vencimento ? diasAte(d.vencimento) < 0 : diasAte(d.data) < -30
}

export default function Estado({ doc }: { doc: Documento }) {
  if (emAtraso(doc)) return <span className="estado estado-atraso">Em atraso</span>
  const rotulo = doc.tipo === 'orcamento' && doc.estado === 'pendente' ? 'Enviado' : NOME_ESTADO[doc.estado]
  return <span className={`estado estado-${doc.estado}`}>{rotulo}</span>
}
