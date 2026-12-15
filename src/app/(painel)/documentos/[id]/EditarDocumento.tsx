'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import FormDocumento, { faltas } from '@/components/FormDocumento'
import { paraInput, valoresDeDocumento } from '@/components/valores'
import { apagarDocumento, guardarDocumento, linkFicheiro, mudarEstado } from '@/app/acoes'
import type { Cliente, Documento, Projeto } from '@/lib/tipos'

export default function EditarDocumento({ doc, clientes, projetos }: { doc: Documento; clientes: Cliente[]; projetos: Projeto[] }) {
  const router = useRouter()
  const [valores, setValores] = useState(() => valoresDeDocumento(doc))
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null)
  const [pendente, iniciar] = useTransition()

  const correr = (fn: () => Promise<{ erro?: string } | void>, ok?: string) =>
    iniciar(async () => {
      setMsg(null)
      const r = await fn()
      if (r && r.erro) setMsg({ tipo: 'erro', texto: r.erro })
      else if (ok) setMsg({ tipo: 'ok', texto: ok })
    })

  return (
    <div className="pilha">
      {msg && <div className={`alerta alerta-${msg.tipo}`} role={msg.tipo === 'erro' ? 'alert' : 'status'}>{msg.texto}</div>}

      <div className="acoes">
        {doc.estado === 'pendente' && doc.tipo !== 'orcamento' && (
          <button className="btn btn-principal" disabled={pendente} onClick={() => correr(() => mudarEstado(doc.id, 'pago'), 'Marcado como pago.')}>Marcar pago</button>
        )}
        {doc.tipo === 'orcamento' && doc.estado === 'pendente' && (
          <>
            <button className="btn btn-principal" disabled={pendente} onClick={() => correr(() => mudarEstado(doc.id, 'aceite'), 'Orçamento aceite.')}>Aceite</button>
            <button className="btn" disabled={pendente} onClick={() => correr(() => mudarEstado(doc.id, 'recusado'), 'Orçamento recusado.')}>Recusado</button>
          </>
        )}
        {doc.ficheiro_path && (
          <button
            className="btn"
            disabled={pendente}
            onClick={() => {
              // abrir a janela já no clique (o Safari do iPad bloqueia janelas abertas depois de um await)
              const janela = window.open('', '_blank')
              correr(async () => {
                const r = await linkFicheiro(doc.ficheiro_path!)
                if (r.url) {
                  if (janela) janela.location.href = r.url
                  else window.location.href = r.url
                } else janela?.close()
                return r
              })
            }}
          >
            Abrir ficheiro
          </button>
        )}
      </div>

      <section className="cartao-rev">
        <FormDocumento idPrefixo="doc" valores={valores} onChange={setValores} clientes={clientes} projetos={projetos} />
        <div className="acoes" style={{ justifyContent: 'space-between' }}>
          <button
            className="btn btn-perigo btn-pequeno"
            disabled={pendente}
            onClick={() => {
              if (!confirm('Apagar este documento e o ficheiro? Não dá para desfazer.')) return
              correr(async () => {
                const r = await apagarDocumento(doc.id)
                if (!r.erro) router.push('/documentos')
                return r
              })
            }}
          >
            Apagar
          </button>
          <button
            className="btn btn-escuro"
            disabled={pendente}
            onClick={() => {
              const f = faltas(valores)
              if (f.length) return setMsg({ tipo: 'erro', texto: `Falta preencher: ${f.join(', ')}.` })
              correr(() => guardarDocumento({ ...paraInput(valores), id: doc.id, pago_em: doc.pago_em }), 'Guardado.')
            }}
          >
            {pendente ? 'A guardar…' : 'Guardar alterações'}
          </button>
        </div>
      </section>
    </div>
  )
}
