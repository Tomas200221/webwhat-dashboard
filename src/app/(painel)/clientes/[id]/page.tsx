import Link from 'next/link'
import { notFound } from 'next/navigation'
import { carregarTudo } from '@/lib/dados'
import { dataPt, euro } from '@/lib/formato'
import { NOME_ESTADO_PROJETO, NOME_TIPO, TIPOS_RECEITA } from '@/lib/tipos'
import Estado from '@/components/Estado'
import FormCliente from '@/components/FormCliente'
import ApagarCliente from './ApagarCliente'

export const metadata = { title: 'Cliente' }

export default async function ClientePagina({ params }: { params: { id: string } }) {
  const { clientes, documentos, projetos } = await carregarTudo()
  const c = clientes.find((x) => x.id === params.id)
  if (!c) notFound()
  const docs = documentos.filter((d) => d.cliente_id === c.id)
  const receita = docs.filter((d) => TIPOS_RECEITA.includes(d.tipo) && d.estado !== 'cancelado')
  const proj = projetos.filter((p) => p.cliente_id === c.id)

  return (
    <>
      <div className="cabecalho">
        <div>
          <p><Link href="/clientes">← Clientes</Link></p>
          <h1 style={{ marginTop: 8 }}>{c.nome}</h1>
        </div>
        <Link className="btn" href={`/documentos?cliente=${c.id}`}>Documentos deste cliente</Link>
      </div>

      <div className="regua" style={{ marginTop: 0 }}>
        <div><div className="rotulo">Faturado</div><div className="medio">{euro(receita.reduce((s, d) => s + d.valor_base, 0))}</div><div className="sub">sem IVA, desde sempre</div></div>
        <div><div className="rotulo">Recebido</div><div className="medio" style={{ color: 'var(--verde-texto)' }}>{euro(receita.filter((d) => d.estado === 'pago').reduce((s, d) => s + d.a_receber, 0))}</div></div>
        <div><div className="rotulo">Por receber</div><div className="medio" style={{ color: 'var(--ocre)' }}>{euro(receita.filter((d) => d.estado === 'pendente').reduce((s, d) => s + d.a_receber, 0))}</div></div>
        <div><div className="rotulo">Projetos</div><div className="medio">{proj.length}</div><div className="sub"><Link href="/projetos">Gerir projetos</Link></div></div>
      </div>

      <div className="duas">
        <section className="secao">
          <header><h2 className="rotulo">Documentos</h2></header>
          <ul className="razao">
            {docs.length === 0 && <li className="vazia">Sem documentos.</li>}
            {docs.map((d) => (
              <li key={d.id}>
                <div>
                  <Link href={`/documentos/${d.id}`} className="t" style={{ display: 'block', textDecoration: 'none' }}>{NOME_TIPO[d.tipo]} {d.numero ?? ''}</Link>
                  <div className="m">{dataPt(d.data)} · {d.descricao ?? ''}</div>
                </div>
                <div style={{ display: 'grid', justifyItems: 'end', gap: 4 }}><span className="v">{euro(d.a_receber)}</span><Estado doc={d} /></div>
              </li>
            ))}
          </ul>
          {proj.length > 0 && (
            <>
              <h3 className="rotulo" style={{ marginTop: 28, paddingBottom: 10, borderBottom: '1px solid var(--tinta)' }}>Projetos</h3>
              <ul className="razao">
                {proj.map((p) => (
                  <li key={p.id}>
                    <div><div className="t">{p.nome}</div><div className="m">{NOME_ESTADO_PROJETO[p.estado]}{p.anuidade ? ` · anuidade ${euro(Number(p.anuidade))}` : ''}</div></div>
                    <div className="v">{p.valor_acordado ? euro(Number(p.valor_acordado)) : '—'}</div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section className="secao">
          <header><h2 className="rotulo">Dados</h2></header>
          <div className="cartao-rev" style={{ marginTop: 12 }}><FormCliente cliente={c} /></div>
          <div style={{ marginTop: 16 }}><ApagarCliente id={c.id} /></div>
        </section>
      </div>
    </>
  )
}
