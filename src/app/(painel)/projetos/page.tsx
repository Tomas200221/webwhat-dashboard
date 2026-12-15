import { carregarTudo } from '@/lib/dados'
import { calcular } from '@/lib/metricas'
import { dataPt, euro } from '@/lib/formato'
import { NOME_ESTADO_PROJETO } from '@/lib/tipos'
import FormProjeto from '@/components/FormProjeto'

export const metadata = { title: 'Projetos' }

export default async function Projetos() {
  const { projetos, clientes, documentos } = await carregarTudo()
  const m = calcular(documentos, projetos, clientes, new Date().getFullYear())
  const info = new Map(m.projetos.map((x) => [x.p.id, x]))

  return (
    <>
      <div className="cabecalho">
        <div>
          <h1>Projetos</h1>
          <p>O valor acordado e a anuidade de cada projeto. As notas de pagamento associadas contam para o que já está faturado.</p>
        </div>
      </div>

      <ul className="razao" style={{ borderTop: '1px solid var(--tinta)' }}>
        {projetos.length === 0 && <li className="vazia">Ainda sem projetos.</li>}
        {projetos.map((p) => {
          const x = info.get(p.id)
          const cliente = clientes.find((c) => c.id === p.cliente_id)?.nome ?? 'Sem cliente'
          return (
            <li key={p.id} style={{ display: 'block' }}>
              <details>
                <summary style={{ cursor: 'pointer', display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'center', listStyle: 'none' }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="t">{p.nome}</div>
                    <div className="m">
                      {cliente} · {NOME_ESTADO_PROJETO[p.estado]}
                      {p.anuidade ? ` · anuidade ${euro(Number(p.anuidade))}${p.proxima_renovacao ? ` (renova ${dataPt(p.proxima_renovacao)})` : ''}` : ''}
                    </div>
                    {x && p.valor_acordado ? <div className="barra"><span style={{ width: `${x.pct * 100}%` }} /></div> : null}
                  </div>
                  <div className="v">
                    {p.valor_acordado ? euro(Number(p.valor_acordado)) : '—'}
                    {x && x.falta > 0 && <div className="m" style={{ fontWeight: 400 }}>faltam {euro(x.falta)}</div>}
                  </div>
                </summary>
                <div className="cartao-rev" style={{ marginTop: 14 }}>
                  <FormProjeto projeto={p} clientes={clientes} />
                </div>
              </details>
            </li>
          )
        })}
      </ul>

      <section className="secao">
        <header><h2 className="rotulo">Novo projeto</h2></header>
        <div className="cartao-rev" style={{ marginTop: 12 }}><FormProjeto clientes={clientes} /></div>
      </section>
    </>
  )
}
