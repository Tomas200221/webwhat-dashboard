import { Suspense } from 'react'
import Lateral, { type Contagens } from '@/components/Lateral'
import { supabaseServidor } from '@/lib/supabase/server'
import { diasAte } from '@/lib/formato'

export const dynamic = 'force-dynamic'

/* Testa a ligação e conta o que aparece nos contadores do menu.
   Em produção o Next esconde as mensagens de erro dos Server Components,
   por isso, se falhar, o motivo é mostrado no ecrã em vez de um erro genérico. */
async function contar(): Promise<{ contagens: Contagens; erro: string | null }> {
  const vazio: Contagens = { pendentes: 0, atrasados: 0, orcamentos: 0, renovacoes: 0 }
  try {
    const supabase = supabaseServidor()
    const [d, p] = await Promise.all([
      supabase.from('documentos').select('tipo, estado, data, vencimento').eq('estado', 'pendente'),
      supabase.from('projetos').select('anuidade, proxima_renovacao, estado').not('proxima_renovacao', 'is', null),
    ])
    const erro = d.error ?? p.error
    if (erro) return { contagens: vazio, erro: `${erro.message}. Já correste a migração supabase/migrations/0001_dashboard.sql na Supabase?` }
    const receita = (d.data ?? []).filter((x) => x.tipo === 'nota_pagamento' || x.tipo === 'fatura')
    return {
      erro: null,
      contagens: {
        pendentes: receita.length,
        atrasados: receita.filter((x) => (x.vencimento ? diasAte(x.vencimento) < 0 : diasAte(x.data) < -30)).length,
        orcamentos: (d.data ?? []).filter((x) => x.tipo === 'orcamento').length,
        renovacoes: (p.data ?? []).filter((x) => Number(x.anuidade) > 0 && x.estado !== 'cancelado' && x.estado !== 'proposta' && diasAte(x.proxima_renovacao!) <= 60).length,
      },
    }
  } catch (e) {
    return { contagens: vazio, erro: (e as Error).message }
  }
}

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { contagens, erro } = await contar()
  return (
    <div className="app">
      <Suspense>
        <Lateral contagens={contagens} />
      </Suspense>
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
