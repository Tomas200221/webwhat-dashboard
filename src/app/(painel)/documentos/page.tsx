import Link from 'next/link'
import { carregarTudo } from '@/lib/dados'
import { dataPt, euro } from '@/lib/formato'
import { NOME_TIPO, TIPOS, TIPOS_RECEITA } from '@/lib/tipos'
import Estado, { emAtraso } from '@/components/Estado'

export const metadata = { title: 'Documentos' }

type Filtros = { tipo?: string; estado?: string; ano?: string; cliente?: string }

function href(f: Filtros, muda: Filtros) {
  const q = new URLSearchParams()
  const t = { ...f, ...muda }
  for (const [k, v] of Object.entries(t)) if (v) q.set(k, v)
  const s = q.toString()
  return s ? `/documentos?${s}` : '/documentos'
}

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
  const receita = lista.filter((d) => TIPOS_RECEITA.includes(d.tipo) && d.estado !== 'cancelado')
  const somaBase = receita.reduce((s, d) => s + d.valor_base, 0)
  const somaReceber = receita.reduce((s, d) => s + d.a_receber, 0)

  return (
    <>
      <div className="cabecalho">
        <div>
          <h1>Documentos</h1>
          <p>{lista.length} de {documentos.length}{f.cliente ? ` · ${nome.get(f.cliente) ?? ''}` : ''}</p>
        </div>
        <Link href="/documentos/carregar" className="btn btn-principal">Carregar documentos</Link>
      </div>

      <div className="pilha" style={{ gap: 10, marginBottom: 20 }}>
        <nav className="chips" aria-label="Tipo">
          <Link className="chip" href={href(f, { tipo: undefined })} aria-current={!f.tipo ? 'true' : undefined}>Todos</Link>
          {TIPOS.map((t) => (
            <Link key={t} className="chip" href={href(f, { tipo: t })} aria-current={f.tipo === t ? 'true' : undefined}>{NOME_TIPO[t]}</Link>
          ))}
        </nav>
        <nav className="chips" aria-label="Estado e ano">
          {[
            ['', 'Qualquer estado'], ['pendente', 'Pendentes'], ['atraso', 'Em atraso'], ['pago', 'Pagos'], ['aceite', 'Aceites'], ['recusado', 'Recusados'],
          ].map(([v, n]) => (
            <Link key={v} className="chip" href={href(f, { estado: v || undefined })} aria-current={(f.estado ?? '') === v ? 'true' : undefined}>{n}</Link>
          ))}
          {anos.length > 1 && anos.map((a) => (
            <Link key={a} className="chip" href={href(f, { ano: f.ano === a ? undefined : a })} aria-current={f.ano === a ? 'true' : undefined}>{a}</Link>
          ))}
        </nav>
      </div>

      {lista.length === 0 ? (
        <div className="vazio-grande">
          <p>{documentos.length ? 'Nenhum documento com estes filtros.' : 'Ainda não carregaste documentos.'}</p>
          {!documentos.length && <Link href="/documentos/carregar" className="btn btn-principal">Carregar documentos</Link>}
        </div>
      ) : (
        <div className="tabela-wrap">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Documento</th>
                <th>Cliente / fornecedor</th>
                <th>Descrição</th>
                <th className="n">Sem IVA</th>
                <th className="n">Valor</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((d) => (
                <tr key={d.id}>
                  <td className="num" style={{ whiteSpace: 'nowrap' }}>{dataPt(d.data)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <Link href={`/documentos/${d.id}`}>{d.numero ?? 'Sem número'}</Link>
                    <div className="sub" style={{ marginTop: 0 }}>{NOME_TIPO[d.tipo]}</div>
                  </td>
                  <td>{d.tipo === 'despesa' ? d.fornecedor ?? '—' : d.cliente_id ? <Link href={`/clientes/${d.cliente_id}`}>{nome.get(d.cliente_id)}</Link> : '—'}</td>
                  <td style={{ maxWidth: 320, color: 'var(--tinta-2)' }}>{d.descricao ?? ''}</td>
                  <td className="n">{euro(d.valor_base)}</td>
                  <td className="n" style={{ fontWeight: 650 }}>{euro(d.a_receber)}</td>
                  <td><Estado doc={d} /></td>
                </tr>
              ))}
            </tbody>
            {receita.length > 1 && (
              <tfoot>
                <tr>
                  <td colSpan={4}>Receita nesta lista</td>
                  <td className="n">{euro(somaBase)}</td>
                  <td className="n">{euro(somaReceber)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </>
  )
}
