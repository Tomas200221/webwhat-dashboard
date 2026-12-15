'use client'

/* Erros visíveis, nunca silenciosos. */
export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="pilha">
      <div className="cabecalho"><div><h1>Algo correu mal</h1></div></div>
      <div className="alerta alerta-erro" role="alert">
        <strong>{error.message || 'Erro desconhecido.'}</strong>
        {error.digest && <span>Código: {error.digest} (procura-o nos logs da Vercel)</span>}
      </div>
      <div><button className="btn" onClick={reset}>Tentar outra vez</button></div>
    </div>
  )
}
