import Link from 'next/link'
import { carregarTudo } from '@/lib/dados'
import { calcular } from '@/lib/metricas'
import { dataPt, euro } from '@/lib/formato'
import { NOME_ESTADO_PROJETO } from '@/lib/tipos'
import FormProjeto from '@/components/FormProjeto'
import Anel from '@/components/Anel'
import Numero from '@/components/Numero'
import { IcoMais, IcoProjetos, IcoRenovar, IcoTendencia } from '@/components/Icones'

export const metadata = { title: 'Projetos' }

const COR_ESTADO: Record<string, string> = { em_curso: 'ocre', entregue: 'verde', proposta: '', cancelado: 'cinza' }

export default async function Projetos() {
  const { projetos, clientes, documentos } = await carregarTudo()
  const m = calcular(documentos, projetos, clientes, new Date().getFullYear())
  const info = new Map(m.projetos.map((x) => [x.p.id, x]))
  const acordadoTotal = projetos.filter((p) => p.estado !== 'cancelado').reduce((s, p) => s + Number(p.valor_acordado ?? 0), 0)
  const st = (i: number) => ({ ['--i' as string]: i }) as React.CSSProperties

  return (
    <>
      <div className="cabecalho entra">
        <div>
          <p>Valor acordado e anuidade de cada projeto. As notas associadas contam como faturado.</p>
          <h1>Projetos</h1>
        </div>
      </div>

      <div className="resumo">
        <div className="cartao entra" style={st(1)}><span className="chip-ico escuro"><IcoProjetos /></span><div><div className="sub">Valor acordado</div><div className="medio"><Numero valor={acordadoTotal} /></div></div></div>
        <div className="cartao entra" style={st(2)}><span className="chip-ico ocre"><IcoTendencia /></span><div><div className="sub">Por faturar</div><div className="medio"><Numero valor={m.porFaturar} /></div></div></div>
        <div className="cartao entra" style={st(3)}><span className="chip-ico verde"><IcoRenovar /></span><div><div className="sub">Anuidades / ano</div><div className="medio"><Numero valor={m.anuidadesAno} /></div></div></div>
      </div>

      <div className="grelha-cartoes" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
        {projetos.map((p, k) => {
          const x = info.get(p.id)
          const cliente = clientes.find((c) => c.id === p.cliente_id)?.nome ?? 'Sem cliente'
          return (
            <details key={p.id} className="cartao expansivel entra" style={st(k + 4)}>
              <summary className="projeto-c">
                <div className="topo">
                  <Anel pct={x && p.valor_acordado ? x.pct : 0} tamanho={76} espessura={8} i={k}>
                    {p.valor_acordado && x ? `${Math.round(x.pct * 100)}%` : '—'}
                  </Anel>
                  <div style={{ minWidth: 0 }}>
                    <div className="t">{p.nome}</div>
                    <div className="sub">{cliente}</div>
                    <div className="acoes" style={{ marginTop: 8 }}>
                      <span className={`pill ${COR_ESTADO[p.estado]}`}><span className="bola" />{NOME_ESTADO_PROJETO[p.estado]}</span>
                    </div>
                  </div>
                </div>
                <div className="mini-stats">
                  <div><span className="sub">Acordado</span><strong>{p.valor_acordado ? euro(Number(p.valor_acordado)) : '—'}</strong></div>
                  <div><span className="sub">Falta faturar</span><strong style={{ color: x && x.falta ? 'var(--ocre)' : undefined }}>{x ? euro(x.falta) : '—'}</strong></div>
                </div>
                <div className="acoes" style={{ justifyContent: 'space-between' }}>
                  {p.anuidade ? <span className="pill verde">{euro(Number(p.anuidade))} / ano{p.proxima_renovacao ? ` · renova ${dataPt(p.proxima_renovacao)}` : ''}</span> : <span className="pill">sem anuidade</span>}
                  <span className="ligacao">Editar</span>
                </div>
              </summary>
              <FormProjeto projeto={p} clientes={clientes} />
            </details>
          )
        })}

        <details className="cartao expansivel entra" style={st(projetos.length + 4)}>
          <summary className="novo-c" style={{ boxShadow: 'none', background: 'none', minHeight: 200 }}>
            <span className="chip-ico verde" style={{ width: 52, height: 52, borderRadius: 16 }}><IcoMais /></span>
            <strong style={{ color: 'var(--tinta)' }}>Novo projeto</strong>
            <span className="sub">valor acordado, anuidade e data de renovação</span>
          </summary>
          <FormProjeto clientes={clientes} />
        </details>
      </div>
      {projetos.length === 0 && <p className="sub" style={{ marginTop: 16 }}>Dica: cria os projetos dos clientes atuais para veres o que falta faturar. <Link href="/clientes">Ver clientes</Link></p>}
    </>
  )
}
