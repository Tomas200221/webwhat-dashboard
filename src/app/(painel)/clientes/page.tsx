import Link from 'next/link'
import { carregarTudo } from '@/lib/dados'
import { euro, nifBonito } from '@/lib/formato'
import { TIPOS_RECEITA } from '@/lib/tipos'
import FormCliente from '@/components/FormCliente'
import { iniciais } from '@/components/iniciais'
import { IcoMais } from '@/components/Icones'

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
        nproj: projetos.filter((p) => p.cliente_id === c.id && p.estado !== 'cancelado').length,
      }
    })
    .sort((a, b) => b.faturado - a.faturado)

  return (
    <>
      <div className="cabecalho entra">
        <div>
          <p>{clientes.length} cliente{clientes.length === 1 ? '' : 's'} · criados sozinhos quando carregas um documento</p>
          <h1>Clientes</h1>
        </div>
      </div>

      <div className="grelha-cartoes">
        {linhas.map(({ c, faturado, pendente, anuidade, nproj }, k) => (
          <Link key={c.id} href={`/clientes/${c.id}`} className="cartao cliente-c entra" style={{ ['--i' as string]: k + 1 } as React.CSSProperties}>
            <div className="topo">
              <span className={`avatar-i grande ${k % 2 ? 'claro' : ''}`} style={{ width: 52, height: 52, fontSize: 18, borderRadius: 16 }}>{iniciais(c.nome)}</span>
              <div style={{ minWidth: 0 }}>
                <div className="t">{c.nome}</div>
                <div className="sub num">NIF {nifBonito(c.nif)}</div>
              </div>
            </div>
            <div className="mini-stats">
              <div><span className="sub">Faturado</span><strong>{euro(faturado)}</strong></div>
              <div><span className="sub">Por receber</span><strong style={{ color: pendente ? 'var(--ocre)' : undefined }}>{euro(pendente)}</strong></div>
            </div>
            <div className="acoes">
              <span className="pill">{nproj} projeto{nproj === 1 ? '' : 's'}</span>
              {anuidade > 0 && <span className="pill verde">{euro(anuidade)} / ano</span>}
            </div>
          </Link>
        ))}

        <details className="cartao expansivel entra" style={{ ['--i' as string]: linhas.length + 1, gridColumn: linhas.length ? undefined : '1 / -1' } as React.CSSProperties}>
          <summary className="novo-c" style={{ boxShadow: 'none', background: 'none', minHeight: 140 }}>
            <span className="chip-ico verde" style={{ width: 52, height: 52, borderRadius: 16 }}><IcoMais /></span>
            <strong style={{ color: 'var(--tinta)' }}>Novo cliente</strong>
          </summary>
          <FormCliente aoGuardar="limpar" />
        </details>
      </div>
    </>
  )
}
