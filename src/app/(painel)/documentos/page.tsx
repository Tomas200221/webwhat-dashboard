import Link from 'next/link'
import { carregarTudo } from '@/lib/dados'
import { dataPt, euro } from '@/lib/formato'
import { NOME_TIPO, TIPOS, TIPOS_RECEITA } from '@/lib/tipos'
import Estado, { emAtraso } from '@/components/Estado'
import IconeTipo from '@/components/IconeTipo'
import Numero from '@/components/Numero'
import { IcoAmpulheta, IcoCarregar, IcoDocumentos, IcoTendencia } from '@/components/Icones'

export const metadata = { title: 'Documentos' }

type Filtros = { tipo?: string; estado?: string; ano?: string; cliente?: string }

function href(f: Filtros, muda: Filtros) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries({ ...f, ...muda })) if (v) q.set(k, v)
  const s = q.toString()
  return s ? `/documentos?${s}` : '/documentos'
}

const TITULOS: Record<string, string> = { orcamento: 'Orçamentos', despesa: 'Despesas', nota_pagamento: 'Notas de pagamento', fatura: 'Faturas', recibo: 'Recibos' }

export default async function Documentos({ searchParams }: { searchParams: Filtros }) {
  const { documentos, clientes } = await carregarTudo()
  const nome = new Map(clientes.map((c) => [c.id, c.nome]))
  const f = searchParams
  const anos = [...new Set(documentos.map((d) => d.data.slice(0, 4)))].sort().reverse()

  const lista = documentos.filter((d) => {
    if (f.tipo && d.tipo !== f.tipo) return false
    if (f.ano && !d.data.startsWith(f.ano)) return false
    if (f.cliente && d.cliente_id !== f.cliente) return false
    if (f.estado === 'atraso') return emAtraso(d)
    if (f.estado && d.estado !== f.estado) return false
    return true
  })
  const ativos = lista.filter((d) => d.estado !== 'cancelado')
  const receita = ativos.filter((d) => TIPOS_RECEITA.includes(d.tipo))
  const somaBase = ativos.reduce((s, d) => s + d.valor_base, 0)
  const porReceber = receita.filter((d) => d.estado === 'pendente').reduce((s, d) => s + d.a_receber, 0)
  const titulo = f.estado === 'pendente' && !f.tipo ? 'A receber' : f.tipo ? TITULOS[f.tipo] ?? 'Documentos' : 'Documentos'

  return (
    <>
      <div className="cabecalho entra">
        <div>
          <p>{lista.length} de {documentos.length} documentos{f.cliente ? ` · ${nome.get(f.cliente) ?? ''}` : ''}</p>
          <h1>{titulo}</h1>
        </div>
        <Link href="/documentos/carregar" className="btn btn-principal"><IcoCarregar />Carregar</Link>
      </div>

      <div className="resumo">
        <div className="cartao entra" style={{ ['--i' as string]: 1 } as React.CSSProperties}>
          <span className="chip-ico escuro"><IcoTendencia /></span>
          <div><div className="sub">Total sem IVA</div><div className="medio"><Numero valor={somaBase} /></div></div>
        </div>
        <div className="cartao entra" style={{ ['--i' as string]: 2 } as React.CSSProperties}>
          <span className="chip-ico ocre"><IcoAmpulheta /></span>
          <div><div className="sub">Por receber</div><div className="medio" style={{ color: porReceber ? 'var(--ocre)' : undefined }}><Numero valor={porReceber} /></div></div>
        </div>
        <div className="cartao entra" style={{ ['--i' as string]: 3 } as React.CSSProperties}>
          <span className="chip-ico verde"><IcoDocumentos /></span>
          <div><div className="sub">Documentos</div><div className="medio"><Numero valor={lista.length} formato="inteiro" /></div></div>
        </div>
      </div>

      <div className="filtros entra" style={{ ['--i' as string]: 4 } as React.CSSProperties}>
        <nav className="segmentos" aria-label="Tipo">
          <Link href={href(f, { tipo: undefined })} aria-current={!f.tipo ? 'true' : undefined}>Todos</Link>
          {TIPOS.map((t) => (
            <Link key={t} href={href(f, { tipo: t })} aria-current={f.tipo === t ? 'true' : undefined}>{NOME_TIPO[t]}</Link>
          ))}
        </nav>
        <nav className="segmentos" aria-label="Estado">
          {[['', 'Qualquer estado'], ['pendente', 'Pendentes'], ['atraso', 'Em atraso'], ['pago', 'Pagos'], ['aceite', 'Aceites'], ['recusado', 'Recusados']].map(([v, n]) => (
            <Link key={v} href={href(f, { estado: v || undefined })} aria-current={(f.estado ?? '') === v ? 'true' : undefined}>{n}</Link>
          ))}
        </nav>
        {anos.length > 1 && (
          <nav className="segmentos" aria-label="Ano">
            {anos.map((a) => <Link key={a} href={href(f, { ano: f.ano === a ? undefined : a })} aria-current={f.ano === a ? 'true' : undefined}>{a}</Link>)}
          </nav>
        )}
      </div>

      {lista.length === 0 ? (
        <div className="vazio-grande entra">
          <span className="chip-ico"><IcoDocumentos /></span>
          <p>{documentos.length ? 'Nenhum documento com estes filtros.' : 'Ainda não carregaste documentos.'}</p>
          {!documentos.length && <Link href="/documentos/carregar" className="btn btn-principal">Carregar documentos</Link>}
        </div>
      ) : (
        <div className="doc-lista">
          {lista.map((d, k) => {
            const quem = d.tipo === 'despesa' ? d.fornecedor ?? 'Fornecedor' : d.cliente_id ? nome.get(d.cliente_id) ?? 'Cliente' : 'Sem cliente'
            return (
              <Link key={d.id} href={`/documentos/${d.id}`} className="doc entra" style={{ ['--i' as string]: Math.min(k + 5, 14) } as React.CSSProperties}>
                <IconeTipo tipo={d.tipo} />
                <div className="prin">
                  <div className="t">{quem}</div>
                  <div className="sub">{NOME_TIPO[d.tipo]} {d.numero ?? ''}</div>
                </div>
                <div className="sec">{d.descricao ?? ''}</div>
                <div className="data">{dataPt(d.data)}</div>
                <div className="valor">
                  {euro(d.a_receber)}
                  <div className="sub" style={{ fontWeight: 500 }}>{euro(d.valor_base)} s/ IVA</div>
                </div>
                <div className="estado-c"><Estado doc={d} /></div>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}
