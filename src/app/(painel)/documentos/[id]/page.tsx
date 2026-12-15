import Link from 'next/link'
import { notFound } from 'next/navigation'
import { carregarTudo } from '@/lib/dados'
import { NOME_TIPO } from '@/lib/tipos'
import { dataPt } from '@/lib/formato'
import Estado from '@/components/Estado'
import EditarDocumento from './EditarDocumento'

export const metadata = { title: 'Documento' }

export default async function Documento({ params }: { params: { id: string } }) {
  const { documentos, clientes, projetos } = await carregarTudo()
  const doc = documentos.find((d) => d.id === params.id)
  if (!doc) notFound()
  const extracao = doc.extracao as { metodo?: string; avisos?: string[] } | null

  return (
    <>
      <div className="cabecalho">
        <div>
          <p><Link href="/documentos">← Documentos</Link></p>
          <h1 style={{ marginTop: 8 }}>{NOME_TIPO[doc.tipo]} {doc.numero ?? ''}</h1>
          <p>
            {dataPt(doc.data)} · <Estado doc={doc} />
            {doc.pago_em ? ` · pago a ${dataPt(doc.pago_em)}` : ''}
            {extracao?.metodo ? ` · lido ${extracao.metodo === 'ia' ? 'com IA' : extracao.metodo === 'texto' ? 'automaticamente' : 'à mão'}` : ''}
          </p>
        </div>
      </div>
      <EditarDocumento doc={doc} clientes={clientes} projetos={projetos} />
    </>
  )
}
