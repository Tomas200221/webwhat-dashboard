import Link from 'next/link'
import { notFound } from 'next/navigation'
import { carregarTudo } from '@/lib/dados'
import { NOME_TIPO } from '@/lib/tipos'
import { dataPt, euro } from '@/lib/formato'
import Estado from '@/components/Estado'
import IconeTipo from '@/components/IconeTipo'
import { IcoVoltar } from '@/components/Icones'
import EditarDocumento from './EditarDocumento'

export const metadata = { title: 'Documento' }

export default async function Documento({ params }: { params: { id: string } }) {
  const { documentos, clientes, projetos } = await carregarTudo()
  const doc = documentos.find((d) => d.id === params.id)
  if (!doc) notFound()
  const extracao = doc.extracao as { metodo?: string } | null
  const quem = doc.tipo === 'despesa' ? doc.fornecedor : clientes.find((c) => c.id === doc.cliente_id)?.nome

  return (
    <>
      <div className="cabecalho entra">
        <div>
          <Link href="/documentos" className="voltar"><IcoVoltar />Documentos</Link>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <IconeTipo tipo={doc.tipo} />
            <div>
              <h1>{NOME_TIPO[doc.tipo]} {doc.numero ?? ''}</h1>
              <p>{quem ?? 'Sem cliente'} · {dataPt(doc.data)}</p>
            </div>
          </div>
        </div>
        <div className="acoes">
          <Estado doc={doc} />
          <span className="pill escuro">{euro(doc.a_receber)}</span>
          {doc.pago_em && <span className="pill verde">pago a {dataPt(doc.pago_em)}</span>}
          {extracao?.metodo && <span className="pill">lido {extracao.metodo === 'ia' ? 'com IA' : extracao.metodo === 'texto' ? 'automaticamente' : 'à mão'}</span>}
        </div>
      </div>
      <div className="entra" style={{ ['--i' as string]: 1 } as React.CSSProperties}>
        <EditarDocumento doc={doc} clientes={clientes} projetos={projetos} />
      </div>
    </>
  )
}
