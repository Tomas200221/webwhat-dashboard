import Link from 'next/link'

export default function NaoEncontrado() {
  return (
    <main className="login">
      <div className="pilha" style={{ color: 'var(--papel)', textAlign: 'center' }}>
        <h1>Não encontrei esta página.</h1>
        <Link href="/" className="btn btn-principal">Voltar ao painel</Link>
      </div>
    </main>
  )
}
