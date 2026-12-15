import Link from 'next/link'
import { carregarTudo } from '@/lib/dados'
import { calcular } from '@/lib/metricas'
import { dataPt, diasAte, euro } from '@/lib/formato'
import { NOME_TIPO } from '@/lib/tipos'
import GraficoArea from '@/components/GraficoArea'
import Numero from '@/components/Numero'
import Anel from '@/components/Anel'
import Spark from '@/components/Spark'
import MudarEstado from '@/components/MudarEstado'
import { emAtraso } from '@/components/Estado'
import { iniciais } from '@/components/iniciais'
import {
  IcoAmpulheta, IcoAviso, IcoCarregar, IcoCheck, IcoDespesas, IcoImposto, IcoOrcamentos, IcoProjetos, IcoReceber, IcoRenovar, IcoSeta, IcoTendencia,
} from '@/components/Icones'

export const metadata = { title: 'Visão geral' }

function saudacao() {
  const h = Number(new Intl.DateTimeFormat('pt-PT', { hour: 'numeric', hour12: false, timeZone: 'Europe/Lisbon' }).format(new Date()))
  return h < 6 ? 'Boa noite' : h < 13 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite'
}

const acumular = (l: number[]) => l.reduce<number[]>((acc, v) => [...acc, (acc.at(-1) ?? 0) + v], [])

export default async function Painel({ searchParams }: { searchParams: { ano?: string } }) {
  const { documentos, projetos, clientes } = await carregarTudo()
  const anoAtual = new Date().getFullYear()
  const anos = [...new Set([anoAtual, ...documentos.map((d) => +d.data.slice(0, 4))])].sort((a, b) => b - a)
  const ano = anos.includes(Number(searchParams.ano)) ? Number(searchParams.ano) : anoAtual
  const m = calcular(documentos, projetos, clientes, ano)
  const nomeCliente = new Map(clientes.map((c) => [c.id, c.nome]))

  if (!documentos.length && !projetos.length) {
    return (
      <>
        <div className="cabecalho entra">
          <div>
            <p>{saudacao()}, Tomás</p>
            <h1>Visão geral</h1>
          </div>
        </div>
        <div className="vazio-grande entra" style={{ ['--i' as string]: 1 }}>
          <span className="chip-ico verde" style={{ width: 60, height: 60, borderRadius: 20 }}><IcoCarregar /></span>
          <strong style={{ fontSize: 20 }}>Começa por carregar as tuas notas de pagamento e orçamentos</strong>
          <p>Arrasta os PDFs para a página de carregamento. Os valores, o cliente e as datas são lidos sozinhos — só confirmas e guardas.</p>
          <Link href="/documentos/carregar" className="btn btn-principal">Carregar documentos</Link>
        </div>
      </>
    )
  }

  const variacao = m.faturadoAnoAnterior > 0 ? (m.faturado - m.faturadoAnoAnterior) / m.faturadoAnoAnterior : null
  const totalCobrar = m.recebido + m.porReceber
  const pctRecebido = totalCobrar > 0 ? m.recebido / totalCobrar : 0
  const sparkFat = acumular(m.meses.map((x) => x.pago + x.pendente))
  const sparkDesp = acumular(m.meses.map((x) => x.despesas))
  const sparkRes = sparkFat.map((v, i) => Math.max(0, v - sparkDesp[i]))
  const maxTrim = Math.max(1, ...m.trimestres.map((t) => t.ivaLiq - t.ivaDed))
  const taxa = m.taxaAceitacao
  let i = 0
  const proximo = () => ({ ['--i' as string]: i++ }) as React.CSSProperties

  return (
    <>
      <div className="cabecalho entra" style={proximo()}>
        <div>
          <p>{saudacao()}, Tomás</p>
          <h1>Visão geral {ano}</h1>
        </div>
        <div className="acoes">
          {anos.length > 1 && (
            <nav className="segmentos" aria-label="Ano">
              {anos.map((a) => (
                <Link key={a} href={a === anoAtual ? '/' : `/?ano=${a}`} aria-current={a === ano ? 'true' : undefined}>{a}</Link>
              ))}
            </nav>
          )}
          <Link href="/documentos/carregar" className="btn btn-principal"><IcoCarregar />Carregar</Link>
        </div>
      </div>

      {m.avisos.length > 0 && (
        <div className="avisos entra" style={proximo()} role="status">
          <span className="chip-ico ocre" style={{ background: '#f6dfb3' }}><IcoAviso /></span>
          <div>
            <strong>A ver</strong>
            <ul>{m.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
          </div>
        </div>
      )}

      <div className="bento">
        {/* ── Destaque ── */}
        <section className="cartao hero s8 entra" style={proximo()} aria-labelledby="t-faturado">
          <div className="hero-topo">
            <div>
              <div className="rotulo" id="t-faturado">Faturado em {ano} · sem IVA</div>
              <div className="gigante"><Numero valor={m.faturado} /></div>
              <div className="delta-pill">
                {variacao === null ? (
                  <>Primeiro ano com faturação registada</>
                ) : (
                  <><b className={variacao >= 0 ? 'sobe' : 'desce'}>{variacao >= 0 ? '↑' : '↓'} {Math.abs(variacao * 100).toFixed(0)}%</b> face a {ano - 1}</>
                )}
              </div>
            </div>
          </div>
          <GraficoArea meses={m.meses} />
        </section>

        <div className="coluna s4">
          <section className="cartao cartao-recebido entra" style={proximo()}>
            <div className="anel-wrap">
              <Anel pct={pctRecebido} tamanho={92} espessura={10} fundo="#d9ecca" i={2}>
                <Numero valor={pctRecebido * 100} formato="pct" />
              </Anel>
              <div style={{ minWidth: 0 }}>
                <div className="rotulo">Recebido</div>
                <div className="grande" style={{ color: 'var(--verde-texto)', marginTop: 6 }}><Numero valor={m.recebido} atraso={150} /></div>
                <div className="sub" style={{ marginTop: 6 }}>já entrou na conta</div>
              </div>
            </div>
          </section>

          <Link href="/documentos?estado=pendente" className="cartao cartao-receber entra" style={proximo()}>
            <div className="kpi-topo">
              <span className="chip-ico ocre"><IcoAmpulheta /></span>
              <div className="rotulo">Por receber</div>
              <span style={{ marginLeft: 'auto', color: 'var(--tinta-3)' }}><IcoSeta /></span>
            </div>
            <div className="grande" style={{ color: 'var(--ocre)', marginTop: 16 }}><Numero valor={m.porReceber} atraso={250} /></div>
            <div className="acoes" style={{ marginTop: 12 }}>
              <span className="pill ocre">{m.porReceberQtd} documento{m.porReceberQtd === 1 ? '' : 's'}</span>
              {m.atrasados > 0 && <span className="pill vermelho"><span className="bola" />{m.atrasados} em atraso</span>}
            </div>
          </Link>
        </div>

        {/* ── KPIs ── */}
        <section className="cartao kpi s3 entra" style={proximo()}>
          <div className="kpi-topo"><span className="chip-ico escuro"><IcoTendencia /></span><div className="rotulo">Resultado</div></div>
          <div>
            <div className="medio"><Numero valor={m.resultado} atraso={200} /></div>
            <div className="sub" style={{ marginTop: 4 }}>faturado − despesas</div>
          </div>
          <Spark valores={sparkRes} id="res" />
        </section>

        <section className="cartao kpi s3 entra" style={proximo()}>
          <div className="kpi-topo"><span className="chip-ico ocre"><IcoDespesas /></span><div className="rotulo">Despesas</div></div>
          <div>
            <div className="medio"><Numero valor={m.despesas} atraso={250} /></div>
            <div className="sub" style={{ marginTop: 4 }}>alojamento, domínios, ferramentas</div>
          </div>
          <Spark valores={sparkDesp} id="desp" cor="#e8a33d" />
        </section>

        <section className="cartao kpi s3 entra" style={proximo()}>
          <div className="kpi-topo"><span className="chip-ico verde"><IcoProjetos /></span><div className="rotulo">Por faturar</div></div>
          <div>
            <div className="medio"><Numero valor={m.porFaturar} atraso={300} /></div>
            <div className="sub" style={{ marginTop: 4 }}>resto dos projetos em curso</div>
          </div>
          <div className="barra" style={{ marginTop: 'auto' }}>
            <span style={{ width: `${m.porFaturar + m.faturado > 0 ? (m.faturado / (m.porFaturar + m.faturado)) * 100 : 0}%`, ['--i' as string]: 3 } as React.CSSProperties} />
          </div>
        </section>

        <Link href="/documentos?tipo=orcamento" className="cartao kpi s3 entra" style={proximo()}>
          <div className="kpi-topo"><span className="chip-ico escuro"><IcoOrcamentos /></span><div className="rotulo">Orçamentos</div><span style={{ marginLeft: 'auto', color: 'var(--tinta-3)' }}><IcoSeta /></span></div>
          <div>
            <div className="medio"><Numero valor={m.orcAbertoValor} atraso={350} /></div>
            <div className="sub" style={{ marginTop: 4 }}>{m.orcAbertoQtd} à espera de resposta</div>
          </div>
          <div className="acoes" style={{ marginTop: 'auto' }}>
            <span className="pill verde">{m.orcAceites} aceite{m.orcAceites === 1 ? '' : 's'}</span>
            {taxa !== null && <span className="pill">{Math.round(taxa * 100)}% de sucesso</span>}
          </div>
        </Link>

        {/* ── A receber ── */}
        <section className="cartao flex s7 entra" style={proximo()} aria-labelledby="t-receber">
          <div className="cartao-titulo">
            <h2 id="t-receber"><span className="chip-ico ocre"><IcoReceber /></span>A receber</h2>
            <Link href="/documentos?estado=pendente">Ver todos <IcoSeta /></Link>
          </div>
          {m.pendentes.length === 0 ? (
            <div className="vazio-c"><span className="chip-ico verde"><IcoCheck /></span>Está tudo recebido.</div>
          ) : (
            <div className="lista">
              {m.pendentes.slice(0, 6).map((d) => {
                const atraso = emAtraso(d)
                const dias = -diasAte(d.data)
                const nome = d.cliente_id ? nomeCliente.get(d.cliente_id) ?? 'Cliente' : 'Sem cliente'
                return (
                  <div key={d.id} className="linha-c">
                    <span className="avatar-i">{iniciais(nome)}</span>
                    <Link href={`/documentos/${d.id}`} style={{ minWidth: 0, textDecoration: 'none' }}>
                      <div className="t">{nome}</div>
                      <div className="m">{NOME_TIPO[d.tipo]} {d.numero ?? ''} · {dataPt(d.data)}</div>
                    </Link>
                    <div style={{ display: 'grid', gap: 6, justifyItems: 'end' }}>
                      <span className="v">{euro(d.a_receber)}</span>
                      <div className="acoes" style={{ justifyContent: 'flex-end' }}>
                        <span className={`pill ${atraso ? 'vermelho' : ''}`}>{atraso ? 'em atraso' : `há ${dias} dia${dias === 1 ? '' : 's'}`}</span>
                        <MudarEstado id={d.id} estado="pago" rotulo="Marcar pago" className="btn btn-pequeno btn-escuro" />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <div className="rodape-c">
            <span className="sub">Já recebido este ano</span>
            <div className="acoes">
              <span className="pill verde">{euro(m.recebido)}</span>
              {m.porReceber > 0 && <span className="pill ocre">falta {euro(m.porReceber)}</span>}
            </div>
            <div className="barra" style={{ width: '100%' }}><span style={{ width: `${pctRecebido * 100}%` }} /></div>
          </div>
        </section>

        {/* ── Impostos ── */}
        <section className="cartao s5 entra" style={proximo()} aria-labelledby="t-impostos">
          <div className="cartao-titulo">
            <h2 id="t-impostos"><span className="chip-ico"><IcoImposto /></span>Impostos {ano}</h2>
            <span className="pill">estimativa</span>
          </div>
          <div className="rotulo">IVA a entregar</div>
          <div className="grande" style={{ margin: '6px 0 18px' }}><Numero valor={m.ivaEntregar} atraso={300} /></div>
          <div className="trimestres">
            {m.trimestres.map((t, k) => {
              const v = t.ivaLiq - t.ivaDed
              return (
                <div key={t.t} className="trim">
                  <div className="coluna-b">
                    <span className={v <= 0 ? 'zero' : ''} style={{ height: `${Math.max(6, (Math.max(0, v) / maxTrim) * 100)}%`, ['--i' as string]: k } as React.CSSProperties} />
                  </div>
                  <div className="sub">{t.t}.º trim.</div>
                  <strong>{euro(v)}</strong>
                </div>
              )
            })}
          </div>
          <div className="acoes" style={{ marginTop: 16 }}>
            <span className="pill verde">IRS já retido {euro(m.irsRetido)}</span>
            <span className="pill">IVA liquidado {euro(m.ivaLiquidado)}</span>
            {m.ivaDedutivel > 0 && <span className="pill">dedutível {euro(m.ivaDedutivel)}</span>}
          </div>
          <p className="sub" style={{ marginTop: 14 }}>O IRS retido pelos clientes abate ao IRS do ano. Confirma sempre com o contabilista.</p>
        </section>

        {/* ── Projetos ── */}
        <section className="cartao flex s7 entra" style={proximo()} aria-labelledby="t-projetos">
          <div className="cartao-titulo">
            <h2 id="t-projetos"><span className="chip-ico verde"><IcoProjetos /></span>Projetos</h2>
            <div className="acoes">
              {m.anuidadesAno > 0 && <span className="pill escuro">{euro(m.anuidadesAno)} / ano em anuidades</span>}
              <Link href="/projetos">Gerir <IcoSeta /></Link>
            </div>
          </div>
          {m.projetos.length === 0 ? (
            <div className="vazio-c">Ainda sem projetos. <Link href="/projetos" className="ligacao">Criar o primeiro</Link></div>
          ) : (
            <div className="lista">
              {m.projetos.slice(0, 6).map((x, k) => (
                <div key={x.p.id} className="linha-c">
                  <Anel pct={x.p.valor_acordado ? x.pct : 0} tamanho={52} espessura={6} fundo="#e7e4dc" i={k}>
                    <span style={{ fontSize: 11.5 }}>{x.p.valor_acordado ? `${Math.round(x.pct * 100)}%` : '—'}</span>
                  </Anel>
                  <div style={{ minWidth: 0 }}>
                    <div className="t">{x.p.nome}</div>
                    <div className="m">{x.cliente ?? 'Sem cliente'}{x.p.valor_acordado ? ` · ${euro(x.faturado)} de ${euro(Number(x.p.valor_acordado))}` : ''}</div>
                  </div>
                  <div style={{ display: 'grid', gap: 6, justifyItems: 'end' }}>
                    {x.falta > 0 ? <span className="v">{euro(x.falta)}</span> : x.p.valor_acordado ? <span className="pill verde"><span className="bola" />Faturado</span> : null}
                    {x.falta > 0 && <span className="sub">por faturar</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
          {m.projetos.length > 0 && (
            <div className="rodape-c">
              <span className="sub">Faturado do total acordado</span>
              <span className="pill escuro">{euro(m.projetos.reduce((s, x) => s + x.faturado, 0))} de {euro(m.projetos.reduce((s, x) => s + Number(x.p.valor_acordado ?? 0), 0))}</span>
              <div className="barra escura" style={{ width: '100%' }}><span style={{ width: `${m.projetos.reduce((s, x) => s + Number(x.p.valor_acordado ?? 0), 0) ? (m.projetos.reduce((s, x) => s + x.faturado, 0) / m.projetos.reduce((s, x) => s + Number(x.p.valor_acordado ?? 0), 0)) * 100 : 0}%` }} /></div>
            </div>
          )}
        </section>

        {/* ── Clientes + renovações ── */}
        <div className="coluna s5">
          <section className="cartao entra" style={proximo()} aria-labelledby="t-clientes">
            <div className="cartao-titulo">
              <h2 id="t-clientes">Por cliente</h2>
              <Link href="/clientes">Clientes <IcoSeta /></Link>
            </div>
            {m.porCliente.length === 0 ? (
              <div className="vazio-c">Sem faturação em {ano}.</div>
            ) : (
              <div className="pilha" style={{ gap: 14 }}>
                {m.porCliente.slice(0, 6).map((c, k) => (
                  <div key={c.id ?? 'sem'} style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
                      {c.id ? <Link href={`/clientes/${c.id}`} style={{ fontWeight: 650, textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nome}</Link> : <span style={{ fontWeight: 650 }}>{c.nome}</span>}
                      <span className="num" style={{ fontWeight: 750, whiteSpace: 'nowrap' }}>{euro(c.faturado)}</span>
                    </div>
                    <div className={`barra ${k === 0 ? '' : 'escura'}`}>
                      <span style={{ width: `${m.faturado ? (c.faturado / m.faturado) * 100 : 0}%`, ['--i' as string]: k } as React.CSSProperties} />
                    </div>
                    {c.pendente > 0 && <span className="sub" style={{ color: 'var(--ocre)' }}>{euro(c.pendente)} por receber</span>}
                  </div>
                ))}
              </div>
            )}
          </section>

          {m.renovacoes.length > 0 && (
            <section className="cartao entra" style={proximo()} aria-labelledby="t-renov">
              <div className="cartao-titulo">
                <h2 id="t-renov"><span className="chip-ico escuro"><IcoRenovar /></span>Renovações</h2>
              </div>
              <div className="lista">
                {m.renovacoes.map((r) => (
                  <div key={r.p.id} className="linha-c" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                    <div style={{ minWidth: 0 }}>
                      <div className="t">{r.p.nome}</div>
                      <div className="m">{dataPt(r.p.proxima_renovacao)}</div>
                    </div>
                    <div style={{ display: 'grid', gap: 6, justifyItems: 'end' }}>
                      <span className="v">{euro(Number(r.p.anuidade))}</span>
                      <span className={`pill ${r.dias < 0 ? 'vermelho' : r.dias <= 15 ? 'ocre' : ''}`}>
                        {r.dias < 0 ? `venceu há ${-r.dias} d` : r.dias === 0 ? 'hoje' : `daqui a ${r.dias} d`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
