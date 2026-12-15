'use client'
import { useState, useTransition } from 'react'
import { mudarEstado } from '@/app/acoes'

export default function MudarEstado({ id, estado, rotulo, className = 'btn btn-pequeno' }: { id: string; estado: string; rotulo: string; className?: string }) {
  const [pendente, iniciar] = useTransition()
  const [erro, setErro] = useState<string | null>(null)
  return (
    <span style={{ display: 'inline-grid', gap: 4, justifyItems: 'end' }}>
      <button
        type="button"
        className={className}
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            setErro(null)
            const r = await mudarEstado(id, estado)
            if (r.erro) setErro(r.erro)
          })
        }
      >
        {pendente ? 'A guardar…' : rotulo}
      </button>
      {erro && <span role="alert" style={{ color: 'var(--vermelho)', fontSize: 12 }}>{erro}</span>}
    </span>
  )
}
