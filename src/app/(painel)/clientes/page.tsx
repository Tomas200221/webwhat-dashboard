import Link from 'next/link'
import { carregarTudo } from '@/lib/dados'
import { euro, nifBonito } from '@/lib/formato'
import { TIPOS_RECEITA } from '@/lib/tipos'
import FormCliente from '@/components/FormCliente'

export const metadata = { title: 'Clientes' }

export default async function Clientes() {
  const { clientes, documentos, projetos } = await carregarTudo()
  const linhas = clientes
    .map((c) => {
      const docs = documentos.filter((d) => d.cliente_id === c.id && TIPOS_RECEITA.includes(d.tipo) && d.estado !== 'cancelado')
      return {
        c,
        faturado: docs.reduce((s, d) => s + d.valor_base, 0),
        pendente: docs.filter((d) => d.estado === 'pendente').reduce((s, d) => s + d.a_receber, 0),
        anuidade: projetos.filter((p) => p.cliente_id === c.id && p.estado !== 'cancelado').reduce((s, p) => s + Number(p.anuidade ?? 0), 0),
        ndocs: docs.length,
      }
    })
    .sort((a, b) => b.faturado - a.faturado)

  return (
    <>
      <div className="cabecalho">
        <div>
          <h1>Clientes</h1>
          <p>Criados sozinhos quando carregas um documento de um cliente novo.</p>
        </div>
      </div>
      {linhas.length > 0 && (
        <div className="tabela-wrap">
          <table>
            <thead>
              <tr><th>Cliente</th><th>NIF</th><th className="n">Docs</th><th className="n">Faturado</th><th className="n">Por receber</th><th className="n">Anuidade</th></tr>
            </thead>
            <tbody>
              {linhas.map(({ c, faturado, pendente, anuidade, ndocs }) => (
                <tr key={c.id}>
                  <td><Link href={`/clientes/${c.id}`}>{c.nome}</Link></td>
                  <td className="num">{nifBonito(c.nif)}</td>
                  <td className="n">{ndocs}</td>
                  <td className="n" style={{ fontWeight: 650 }}>{euro(faturado)}</td>
                  <td className="n" style={{ color: pendente ? 'var(--ocre)' : undefined }}>{euro(pendente)}</td>
                  <td className="n">{anuidade ? euro(anuidade) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <section className="secao">
        <header><h2 className="rotulo">Novo cliente</h2></header>
        <div className="cartao-rev" style={{ marginTop: 12 }}><FormCliente aoGuardar="limpar" /></div>
      </section>
    </>
  )
}
