'use client'
import { useState, useTransition } from 'react'
import { apagarCliente } from '@/app/acoes'

export default function ApagarCliente({ id }: { id: string }) {
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()
  return (
    <div className="pilha" style={{ gap: 8 }}>
      {erro && <div className="alerta alerta-erro" role="alert">{erro}</div>}
      <button
        className="btn btn-perigo btn-pequeno"
        style={{ justifySelf: 'start' }} type="button"
        disabled={pendente}
        onClick={() => {
          if (!confirm('Apagar este cliente? Os documentos ficam, mas sem cliente associado.')) return
          iniciar(async () => {
            const r = await apagarCliente(id)
            if (r?.erro) setErro(r.erro)
          })
        }}
      >
        Apagar cliente
      </button>
    </div>
  )
}
