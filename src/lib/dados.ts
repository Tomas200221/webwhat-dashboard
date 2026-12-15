import 'server-only'
import { supabaseServidor } from './supabase/server'
import type { Cliente, Documento, Projeto } from './tipos'
import { normalizar } from './metricas'

/* Lê tudo de uma vez. Para uma empresa de uma pessoa são dezenas ou
   centenas de linhas — mais simples e rápido do que várias consultas. */
export async function carregarTudo() {
  const supabase = supabaseServidor()
  const [d, p, c] = await Promise.all([
    supabase.from('documentos').select('*').order('data', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('projetos').select('*').order('created_at', { ascending: false }),
    supabase.from('clientes').select('*').order('nome'),
  ])
  const erro = d.error ?? p.error ?? c.error
  if (erro) throw new Error(`Erro a ler a base de dados: ${erro.message}. Já correste a migração supabase/migrations/0001_dashboard.sql?`)
  return {
    documentos: (d.data as Documento[]).map(normalizar),
    projetos: p.data as Projeto[],
    clientes: c.data as Cliente[],
  }
}
