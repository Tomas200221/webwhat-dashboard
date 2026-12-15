'use client'
import { useFormState, useFormStatus } from 'react-dom'
import { entrar } from '@/app/acoes'

function Botao() {
  const { pending } = useFormStatus()
  return (
    <button className="btn btn-escuro" disabled={pending} style={{ width: '100%', marginTop: 4 }}>
      {pending ? 'A entrar…' : 'Entrar'}
    </button>
  )
}

export default function FormLogin({ semAcesso }: { semAcesso: boolean }) {
  const [estado, acao] = useFormState(entrar, null)
  return (
    <form action={acao}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/avatar.webp" alt="webwhat?" width={128} height={128} />
      <div>
        <h1>Bem-vindo de volta</h1>
        <p style={{ color: 'var(--tinta-2)', marginTop: 4 }}>Painel da webwhat?</p>
      </div>
      {semAcesso && <div className="alerta alerta-erro">Esta conta não tem acesso ao painel.</div>}
      {estado?.erro && <div className="alerta alerta-erro" role="alert">{estado.erro}</div>}
      <label className="campo">
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="campo">
        <span>Palavra-passe</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <Botao />
    </form>
  )
}
