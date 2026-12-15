import Link from 'next/link'
import { notFound } from 'next/navigation'
import { carregarTudo } from '@/lib/dados'
import { dataPt, euro, nifBonito } from '@/lib/formato'
import { NOME_ESTADO_PROJETO, NOME_TIPO, TIPOS_RECEITA } from '@/lib/tipos'
import Estado from '@/components/Estado'
import FormCliente from '@/components/FormCliente'
import IconeTipo from '@/components/IconeTipo'
import Numero from '@/components/Numero'
import { iniciais } from '@/components/iniciais'
import { IcoAmpulheta, IcoCheck, IcoProjetos, IcoSeta, IcoTendencia, IcoVoltar } from '@/components/Icones'
import ApagarCliente from './ApagarCliente'

export const metadata = { title: 'Cliente' }

export default async function ClientePagina({ params }: { params: { id: string } }) {
  const { clientes, documentos, projetos } = await carregarTudo()
  const c = clientes.find((x) => x.id === params.id)
  if (!c) notFound()
  const docs = documentos.filter((d) => d.cliente_id === c.id)
  const receita = docs.filter((d) => TIPOS_RECEITA.includes(d.tipo) && d.estado !== 'cancelado')
  const proj = projetos.filter((p) => p.cliente_id === c.id)
  const faturado = receita.reduce((s, d) => s + d.valor_base, 0)
  const recebido = receita.filter((d) => d.estado === 'pago').reduce((s, d) => s + d.a_receber, 0)
  const pendente = receita.filter((d) => d.estado === 'pendente').reduce((s, d) => s + d.a_receber, 0)
  const st = (i: number) => ({ ['--i' as string]: i }) as React.CSSProperties

  return (
    <>
      <div className="cabecalho entra">
        <div>
          <Link href="/clientes" className="voltar"><IcoVoltar />Clientes</Link>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <span className="avatar-i grande">{iniciais(c.nome)}</span>
            <div>
              <h1>{c.nome}</h1>
              <p className="num">NIF {nifBonito(c.nif)}{c.email ? ` · ${c.email}` : ''}</p>
            </div>
          </div>
        </div>
        <Link className="btn" href={`/documentos?cliente=${c.id}`}>Documentos <IcoSeta /></Link>
      </div>

      <div className="resumo">
        <div className="cartao entra" style={st(1)}><span className="chip-ico escuro"><IcoTendencia /></span><div><div className="sub">Faturado</div><div className="medio"><Numero valor={faturado} /></div></div></div>
        <div className="cartao entra" style={st(2)}><span className="chip-ico verde"><IcoCheck /></span><div><div className="sub">Recebido</div><div className="medio" style={{ color: 'var(--verde-texto)' }}><Numero valor={recebido} /></div></div></div>
        <div className="cartao entra" style={st(3)}><span className="chip-ico ocre"><IcoAmpulheta /></span><div><div className="sub">Por receber</div><div className="medio" style={{ color: pendente ? 'var(--ocre)' : undefined }}><Numero valor={pendente} /></div></div></div>
        <div className="cartao entra" style={st(4)}><span className="chip-ico"><IcoProjetos /></span><div><div className="sub">Projetos</div><div className="medio"><Numero valor={proj.length} formato="inteiro" /></div></div></div>
      </div>

      <div className="bento">
        <div className="coluna s7">
          <section className="cartao entra" style={st(5)}>
            <div className="cartao-titulo"><h2>Documentos</h2></div>
            {docs.length === 0 ? <div className="vazio-c">Sem documentos.</div> : (
              <div className="lista">
                {docs.map((d) => (
                  <Link key={d.id} href={`/documentos/${d.id}`} className="linha-c">
                    <IconeTipo tipo={d.tipo} />
                    <div style={{ minWidth: 0 }}>
                      <div className="t">{NOME_TIPO[d.tipo]} {d.numero ?? ''}</div>
                      <div className="m">{dataPt(d.data)} · {d.descricao ?? ''}</div>
                    </div>
                    <div style={{ display: 'grid', justifyItems: 'end', gap: 6 }}><span className="v">{euro(d.a_receber)}</span><Estado doc={d} /></div>
                  </Link>
                ))}
              </div>
            )}
          </section>
          {proj.length > 0 && (
            <section className="cartao entra" style={st(6)}>
              <div className="cartao-titulo"><h2>Projetos</h2><Link href="/projetos">Gerir <IcoSeta /></Link></div>
              <div className="lista">
                {proj.map((p) => (
                  <div key={p.id} className="linha-c">
                    <span className="chip-ico verde"><IcoProjetos /></span>
                    <div style={{ minWidth: 0 }}><div className="t">{p.nome}</div><div className="m">{NOME_ESTADO_PROJETO[p.estado]}{p.anuidade ? ` · anuidade ${euro(Number(p.anuidade))}` : ''}</div></div>
                    <span className="v">{p.valor_acordado ? euro(Number(p.valor_acordado)) : '—'}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        <div className="coluna s5">
          <section className="cartao entra" style={st(6)}>
            <div className="cartao-titulo"><h2>Dados do cliente</h2></div>
            <FormCliente cliente={c} />
          </section>
          <div className="entra" style={st(7)}><ApagarCliente id={c.id} /></div>
        </div>
      </div>
    </>
  )
}
