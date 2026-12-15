import Link from 'next/link'
import { carregarTudo } from '@/lib/dados'
import { calcular } from '@/lib/metricas'
import { dataPt, diasAte, euro } from '@/lib/formato'
import { NOME_TIPO } from '@/lib/tipos'
import GraficoMensal from '@/components/GraficoMensal'
import MudarEstado from '@/components/MudarEstado'
import { emAtraso } from '@/components/Estado'

export const metadata = { title: 'Painel' }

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
        <div className="cabecalho">
          <div>
            <h1>Painel</h1>
            <p>Ainda não há nada carregado.</p>
          </div>
        </div>
        <div className="vazio-grande">
          <strong style={{ fontSize: 20 }}>Começa por carregar as tuas notas de pagamento e orçamentos</strong>
          <p>Arrasta os PDFs para a página de carregamento. Os valores, o cliente e as datas são lidos sozinhos — só confirmas e guardas.</p>
          <Link href="/documentos/carregar" className="btn btn-principal">Carregar documentos</Link>
        </div>
      </>
    )
  }

  const variacao = m.faturadoAnoAnterior > 0 ? (m.faturado - m.faturadoAnoAnterior) / m.faturadoAnoAnterior : null

  return (
    <>
      <div className="cabecalho">
        <div>
          <h1>Painel {ano}</h1>
          <p>Valores sem IVA, salvo indicação.</p>
        </div>
        <div className="acoes">
          {anos.length > 1 && (
            <nav className="chips" aria-label="Ano">
              {anos.map((a) => (
                <Link key={a} href={a === anoAtual ? '/' : `/?ano=${a}`} className="chip" aria-current={a === ano ? 'true' : undefined}>
                  {a}
                </Link>
              ))}
            </nav>
          )}
          <Link href="/documentos/carregar" className="btn btn-principal">Carregar documentos</Link>
        </div>
      </div>

      {m.avisos.length > 0 && (
        <div className="alerta alerta-aviso" style={{ marginBottom: 24 }} role="status">
          <strong>A ver</strong>
          <ul>{m.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}

      <section className="destaque" aria-labelledby="faturado">
        <div>
          <div className="rotulo" id="faturado">Faturado em {ano}</div>
          <div className="grande">{euro(m.faturado)}</div>
          <p className="delta">
            {variacao === null ? (
              <>Sem faturação em {ano - 1} para comparar.</>
            ) : (
              <>
                <b className={variacao >= 0 ? 'sobe' : 'desce'}>{variacao >= 0 ? '+' : ''}{(variacao * 100).toFixed(0)}%</b> face a {ano - 1} ({euro(m.faturadoAnoAnterior)})
              </>
            )}
          </p>
        </div>
        <GraficoMensal meses={m.meses} />
      </section>

      <div className="regua">
        <div>
          <div className="rotulo">Recebido</div>
          <div className="medio" style={{ color: 'var(--verde-texto)' }}>{euro(m.recebido)}</div>
          <div className="sub">entrou na conta em {ano}</div>
        </div>
        <div>
          <div className="rotulo">Por receber</div>
          <div className="medio" style={{ color: m.porReceber ? 'var(--ocre)' : undefined }}>{euro(m.porReceber)}</div>
          <div className="sub">
            {m.porReceberQtd} documento(s){m.atrasados ? <> · <span style={{ color: 'var(--vermelho)' }}>{m.atrasados} em atraso</span></> : null}
          </div>
        </div>
        <div>
          <div className="rotulo">Despesas</div>
          <div className="medio">{euro(m.despesas)}</div>
          <div className="sub">alojamento, domínios, ferramentas…</div>
        </div>
        <div>
          <div className="rotulo">Resultado</div>
          <div className="medio">{euro(m.resultado)}</div>
          <div className="sub">faturado − despesas</div>
        </div>
      </div>

      <div className="regua" style={{ marginTop: 0, borderTop: 0 }}>
        <div>
          <div className="rotulo">Por faturar</div>
          <div className="medio">{euro(m.porFaturar)}</div>
          <div className="sub">resto dos projetos em curso</div>
        </div>
        <div>
          <div className="rotulo">Orçamentos em aberto</div>
          <div className="medio">{euro(m.orcAbertoValor)}</div>
          <div className="sub">
            {m.orcAbertoQtd} enviado(s){m.taxaAceitacao !== null ? ` · ${Math.round(m.taxaAceitacao * 100)}% aceites` : ''}
          </div>
        </div>
        <div>
          <div className="rotulo">Anuidades</div>
          <div className="medio">{euro(m.anuidadesAno)}</div>
          <div className="sub">receita recorrente por ano</div>
        </div>
        <div>
          <div className="rotulo">IVA a entregar</div>
          <div className="medio">{euro(m.ivaEntregar)}</div>
          <div className="sub">estimativa · IRS retido {euro(m.irsRetido)}</div>
        </div>
      </div>

      <div className="duas">
        <section className="secao" aria-labelledby="a-receber">
          <header>
            <h2 className="rotulo" id="a-receber">A receber</h2>
            <Link href="/documentos?estado=pendente">Ver todos</Link>
          </header>
          <ul className="razao">
            {m.pendentes.length === 0 && <li className="vazia">Tudo recebido.</li>}
            {m.pendentes.slice(0, 8).map((d) => {
              const atraso = emAtraso(d)
              const dias = -diasAte(d.data)
              return (
                <li key={d.id}>
                  <div style={{ minWidth: 0 }}>
                    <Link href={`/documentos/${d.id}`} className="t" style={{ display: 'block', textDecoration: 'none' }}>
                      {d.cliente_id ? nomeCliente.get(d.cliente_id) : 'Sem cliente'}
                    </Link>
                    <div className="m">
                      {NOME_TIPO[d.tipo]} {d.numero ?? ''} · {dataPt(d.data)} ·{' '}
                      <span style={{ color: atraso ? 'var(--vermelho)' : undefined }}>{atraso ? 'em atraso' : `há ${dias} dia(s)`}</span>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gap: 6, justifyItems: 'end' }}>
                    <span className="v">{euro(d.a_receber)}</span>
                    <MudarEstado id={d.id} estado="pago" rotulo="Marcar pago" />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="secao" aria-labelledby="impostos">
          <header>
            <h2 className="rotulo" id="impostos">Impostos {ano} · estimativa</h2>
          </header>
          <div className="tabela-wrap" style={{ background: 'transparent', border: 0, borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Trim.</th>
                  <th className="n">IVA liq.</th>
                  <th className="n">IVA ded.</th>
                  <th className="n">A entregar</th>
                  <th className="n">IRS retido</th>
                </tr>
              </thead>
              <tbody>
                {m.trimestres.map((t) => (
                  <tr key={t.t}>
                    <td>{t.t}.º</td>
                    <td className="n">{euro(t.ivaLiq)}</td>
                    <td className="n">{euro(t.ivaDed)}</td>
                    <td className="n" style={{ fontWeight: 650 }}>{euro(t.ivaLiq - t.ivaDed)}</td>
                    <td className="n">{euro(t.irs)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Ano</td>
                  <td className="n">{euro(m.ivaLiquidado)}</td>
                  <td className="n">{euro(m.ivaDedutivel)}</td>
                  <td className="n">{euro(m.ivaEntregar)}</td>
                  <td className="n">{euro(m.irsRetido)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="sub" style={{ marginTop: 10 }}>
            O IRS retido pelos clientes é imposto já adiantado — abate ao IRS do ano. Confirma sempre os valores com o teu contabilista.
          </p>
        </section>
      </div>

      <div className="duas">
        <section className="secao" aria-labelledby="projetos">
          <header>
            <h2 className="rotulo" id="projetos">Projetos</h2>
            <Link href="/projetos">Gerir</Link>
          </header>
          <ul className="razao">
            {m.projetos.length === 0 && (
              <li className="vazia">
                Ainda sem projetos. <Link href="/projetos">Cria um</Link> com o valor acordado e a anuidade para veres o que falta faturar.
              </li>
            )}
            {m.projetos.slice(0, 8).map((x) => (
              <li key={x.p.id} style={{ gridTemplateColumns: '1fr auto' }}>
                <div style={{ minWidth: 0 }}>
                  <div className="t">{x.p.nome}</div>
                  <div className="m">
                    {x.cliente ?? 'Sem cliente'}
                    {x.p.valor_acordado ? ` · ${euro(x.faturado)} de ${euro(Number(x.p.valor_acordado))}` : ''}
                    {x.p.anuidade ? ` · anuidade ${euro(Number(x.p.anuidade))}` : ''}
                  </div>
                  {x.p.valor_acordado ? (
                    <div className="barra" aria-label={`${Math.round(x.pct * 100)}% faturado`}>
                      <span style={{ width: `${x.pct * 100}%` }} />
                    </div>
                  ) : null}
                </div>
                <div className="v">
                  {x.falta > 0 ? (
                    <>
                      {euro(x.falta)}
                      <div className="m" style={{ fontWeight: 400 }}>por faturar</div>
                    </>
                  ) : x.p.valor_acordado ? (
                    <span className="estado estado-pago">Faturado</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="secao" aria-labelledby="clientes">
          <header>
            <h2 className="rotulo" id="clientes">Por cliente · {ano}</h2>
            <Link href="/clientes">Clientes</Link>
          </header>
          <ul className="razao">
            {m.porCliente.length === 0 && <li className="vazia">Sem faturação em {ano}.</li>}
            {m.porCliente.map((c) => (
              <li key={c.id ?? 'sem'}>
                <div style={{ minWidth: 0 }}>
                  {c.id ? (
                    <Link href={`/clientes/${c.id}`} className="t" style={{ display: 'block', textDecoration: 'none' }}>{c.nome}</Link>
                  ) : (
                    <div className="t">{c.nome}</div>
                  )}
                  <div className="barra">
                    <span style={{ width: `${m.faturado ? (c.faturado / m.faturado) * 100 : 0}%`, background: 'var(--tinta)' }} />
                  </div>
                </div>
                <div className="v">
                  {euro(c.faturado)}
                  {c.pendente > 0 && <div className="m" style={{ color: 'var(--ocre)', fontWeight: 400 }}>{euro(c.pendente)} pendente</div>}
                </div>
              </li>
            ))}
          </ul>
          {m.renovacoes.length > 0 && (
            <>
              <h3 className="rotulo" style={{ marginTop: 28, paddingBottom: 10, borderBottom: '1px solid var(--tinta)' }}>Renovações próximas</h3>
              <ul className="razao">
                {m.renovacoes.map((r) => (
                  <li key={r.p.id}>
                    <div>
                      <div className="t">{r.p.nome}</div>
                      <div className="m" style={{ color: r.dias < 0 ? 'var(--vermelho)' : undefined }}>
                        {r.dias < 0 ? `venceu há ${-r.dias} dia(s)` : r.dias === 0 ? 'vence hoje' : `daqui a ${r.dias} dia(s)`} · {dataPt(r.p.proxima_renovacao)}
                      </div>
                    </div>
                    <div className="v">{euro(Number(r.p.anuidade))}</div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  )
}
