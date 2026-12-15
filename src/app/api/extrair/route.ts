/* Lê um ficheiro que o browser já pôs no storage (pasta pendentes/) e
   devolve os campos encontrados para o formulário de revisão.
   Nada é gravado na base de dados aqui — só depois de confirmares. */

import { NextResponse } from 'next/server'
import { supabaseServidor } from '@/lib/supabase/server'
import { lerPdf } from '@/lib/extrair/pdf'
import { lerHeuristica } from '@/lib/extrair/heuristica'
import { iaDisponivel, lerComIa } from '@/lib/extrair/ia'
import { EXTRAIDO_VAZIO, type Extraido, type ResultadoExtracao } from '@/lib/tipos'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req: Request) {
  const supabase = supabaseServidor()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'Sessão expirada. Volta a entrar.' }, { status: 401 })

  let corpo: { path?: string; mime?: string; hash?: string }
  try {
    corpo = await req.json()
  } catch {
    return NextResponse.json({ erro: 'Pedido inválido.' }, { status: 400 })
  }
  const { path, mime = 'application/pdf', hash } = corpo
  if (!path || !path.startsWith('pendentes/')) return NextResponse.json({ erro: 'Caminho do ficheiro inválido.' }, { status: 400 })

  const avisos: string[] = []
  // NIF do Tomás por omissão; MEU_NIF no .env permite mudar sem tocar no código
  const meuNif = (process.env.MEU_NIF || '253369916').replace(/\D/g, '')
  if (meuNif.length !== 9) avisos.push(`MEU_NIF no .env é inválido ("${process.env.MEU_NIF}") — não consigo distinguir documentos teus de despesas.`)

  // Ficheiro igual já carregado?
  let duplicado: ResultadoExtracao['duplicado'] = null
  if (hash) {
    const { data } = await supabase.from('documentos').select('id, numero').eq('ficheiro_hash', hash).maybeSingle()
    if (data) duplicado = data
  }

  const { data: blob, error: erroDl } = await supabase.storage.from('documentos').download(path)
  if (erroDl || !blob) return NextResponse.json({ erro: `Não consegui abrir o ficheiro no storage: ${erroDl?.message ?? 'vazio'}` }, { status: 500 })
  const bytes = new Uint8Array(await blob.arrayBuffer())

  let campos: Extraido = { ...EXTRAIDO_VAZIO }
  let metodo: ResultadoExtracao['metodo'] = 'nenhum'

  // 1) Regras sobre o texto do PDF
  if (mime === 'application/pdf') {
    try {
      const texto = await lerPdf(bytes.slice())
      avisos.push(...texto.avisos)
      if (texto.celulas.length) {
        const r = lerHeuristica(texto, meuNif)
        campos = r.campos
        avisos.push(...r.avisos)
        metodo = 'texto'
      }
    } catch (e) {
      avisos.push(`Erro a ler o texto do PDF: ${(e as Error).message}`)
    }
  }

  // 2) IA quando as regras não chegaram (imagem, digitalização, valores em falta)
  const incompleto = campos.valor_base === null || campos.total === null || !campos.data || !campos.tipo
  if (incompleto) {
    if (iaDisponivel()) {
      try {
        const ia = await lerComIa(bytes, mime, meuNif)
        // a IA preenche o que faltar; o que as regras leram mantém-se
        for (const k of Object.keys(ia) as (keyof Extraido)[]) {
          if (campos[k] === null && ia[k] !== null) (campos as unknown as Record<string, unknown>)[k] = ia[k]
        }
        metodo = 'ia'
      } catch (e) {
        avisos.push(`A leitura por IA falhou: ${(e as Error).message}`)
      }
    } else {
      avisos.push(
        mime === 'application/pdf'
          ? 'Não consegui ler todos os valores. Preenche os que faltam (ou define ANTHROPIC_API_KEY para leitura por IA).'
          : 'Imagens só são lidas com IA (ANTHROPIC_API_KEY). Preenche os campos à mão.',
      )
    }
  }

  // Associar a cliente e projeto existentes
  let cliente_id: string | null = null
  if (campos.cliente_nif) {
    const { data } = await supabase.from('clientes').select('id').eq('nif', campos.cliente_nif).maybeSingle()
    cliente_id = data?.id ?? null
  }
  if (!cliente_id && campos.cliente_nome) {
    const { data } = await supabase.from('clientes').select('id').ilike('nome', campos.cliente_nome).limit(1)
    cliente_id = data?.[0]?.id ?? null
  }
  let projeto_id: string | null = null
  if (cliente_id) {
    const { data } = await supabase.from('projetos').select('id').eq('cliente_id', cliente_id).neq('estado', 'cancelado')
    if (data?.length === 1) projeto_id = data[0].id
  }

  if (campos.numero && campos.tipo && campos.tipo !== 'despesa') {
    const { data } = await supabase.from('documentos').select('id').eq('tipo', campos.tipo).eq('numero', campos.numero).limit(1)
    if (data?.length) avisos.push(`Já existe um documento com o número ${campos.numero}. Confirma se não é repetido.`)
  }

  const resultado: ResultadoExtracao = { campos, metodo, avisos, cliente_id, projeto_id, duplicado }
  return NextResponse.json(resultado)
}
