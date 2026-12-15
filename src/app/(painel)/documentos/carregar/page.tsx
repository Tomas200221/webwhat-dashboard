import { carregarTudo } from '@/lib/dados'
import Carregador from './Carregador'

export const metadata = { title: 'Carregar documentos' }

export default async function Carregar() {
  const { clientes, projetos } = await carregarTudo()
  const ia = Boolean(process.env.ANTHROPIC_API_KEY)
  return (
    <>
      <div className="cabecalho entra">
        <div>
          <h1>Carregar documentos</h1>
          <p style={{ maxWidth: '70ch' }}>
            Os PDFs são lidos sozinhos: tipo, número, cliente, datas e valores. Revês e guardas — o painel atualiza logo.
            {ia ? ' Fotografias e digitalizações são lidas com IA.' : ' Para ler fotografias e digitalizações, define ANTHROPIC_API_KEY.'}
          </p>
        </div>
      </div>
      <Carregador clientes={clientes} projetos={projetos} />
    </>
  )
}
