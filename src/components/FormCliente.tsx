'use client'
import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { guardarCliente } from '@/app/acoes'
import type { Cliente } from '@/lib/tipos'

export default function FormCliente({ cliente, aoGuardar }: { cliente?: Cliente; aoGuardar?: 'ir' | 'limpar' }) {
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [pendente, iniciar] = useTransition()
  const form = useRef<HTMLFormElement>(null)
  const router = useRouter()
  return (
    <form
      ref={form}
      className="pilha"
      action={(fd) =>
        iniciar(async () => {
          setErro(null); setOk(false)
          const r = await guardarCliente(fd)
          if (r.erro) return setErro(r.erro)
          if (aoGuardar === 'ir' && r.id) router.push(`/clientes/${r.id}`)
          else if (aoGuardar === 'limpar') form.current?.reset()
          setOk(true)
        })
      }
    >
      {cliente && <input type="hidden" name="id" value={cliente.id} />}
      {erro && <div className="alerta alerta-erro" role="alert">{erro}</div>}
      {ok && !erro && <div className="alerta alerta-ok" role="status">Guardado.</div>}
      <div className="grelha-form">
        <label className="campo" style={{ gridColumn: 'span 2' }}><span>Nome</span><input name="nome" defaultValue={cliente?.nome} required /></label>
        <label className="campo"><span>NIF</span><input name="nif" defaultValue={cliente?.nif ?? ''} inputMode="numeric" /></label>
        <label className="campo"><span>Email</span><input name="email" type="email" defaultValue={cliente?.email ?? ''} /></label>
        <label className="campo"><span>Telefone</span><input name="telefone" defaultValue={cliente?.telefone ?? ''} /></label>
        <label className="campo largo"><span>Morada</span><input name="morada" defaultValue={cliente?.morada ?? ''} /></label>
        <label className="campo largo"><span>Notas</span><textarea name="notas" rows={2} defaultValue={cliente?.notas ?? ''} /></label>
      </div>
      <div className="acoes"><button className="btn btn-escuro" disabled={pendente}>{pendente ? 'A guardar…' : cliente ? 'Guardar cliente' : 'Adicionar cliente'}</button></div>
    </form>
  )
}
