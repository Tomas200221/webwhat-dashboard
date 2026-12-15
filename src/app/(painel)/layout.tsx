import Lateral from '@/components/Lateral'
import { supabaseServidor } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/* Em produção o Next esconde as mensagens de erro dos Server Components.
   Por isso a ligação à base de dados é testada aqui e, se falhar, o
   motivo aparece no ecrã em vez de um erro genérico. */
async function verificarLigacao(): Promise<string | null> {
  try {
    const { error } = await supabaseServidor().from('documentos').select('id', { head: true, count: 'exact' })
    if (error) return `${error.message}. Já correste a migração supabase/migrations/0001_dashboard.sql na Supabase?`
    return null
  } catch (e) {
    return (e as Error).message
  }
}

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const erro = await verificarLigacao()
  return (
    <div className="app">
      <Lateral />
      <main className="conteudo">
        {erro ? (
          <div className="pilha">
            <div className="cabecalho"><div><h1>Sem ligação à base de dados</h1></div></div>
            <div className="alerta alerta-erro" role="alert">{erro}</div>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  )
}
