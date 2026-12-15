'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { supabaseServidor } from '@/lib/supabase/server'
import { ESTADOS, ESTADOS_PROJETO, TIPOS, type EstadoDoc, type TipoDoc } from '@/lib/tipos'
import { hojeIso } from '@/lib/formato'
import { lerNumero } from '@/lib/numeros'

export type Resposta = { erro?: string; id?: string }

async function exigirSessao() {
  const supabase = supabaseServidor()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessão expirada. Volta a entrar.')
  return supabase
}

const numero = lerNumero

const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
const data = (v: unknown): string | null => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)

function atualizarTudo() {
  revalidatePath('/', 'layout')
}

// ── Documentos ──────────────────────────────────────────────

export interface DocumentoInput {
  id?: string
  tipo: string
  numero?: string | null
  data: string
  vencimento?: string | null
  cliente_id?: string | null
  cliente_nome?: string | null // cria cliente novo se cliente_id vier vazio
  cliente_nif?: string | null
  cliente_morada?: string | null
  projeto_id?: string | null
  fornecedor?: string | null
  descricao?: string | null
  valor_base: number | string | null
  iva_taxa?: number | string | null
  iva?: number | string | null
  total?: number | string | null
  retencao?: number | string | null
  a_receber?: number | string | null
  estado: string
  pago_em?: string | null
  ficheiro_path?: string | null
  ficheiro_nome?: string | null
  ficheiro_hash?: string | null
  extracao?: unknown
}

export async function guardarDocumento(input: DocumentoInput): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()

    if (!(TIPOS as readonly string[]).includes(input.tipo)) return { erro: 'Escolhe o tipo de documento.' }
    if (!(ESTADOS as readonly string[]).includes(input.estado)) return { erro: 'Estado inválido.' }
    const dataDoc = data(input.data)
    if (!dataDoc) return { erro: 'A data do documento é obrigatória.' }

    const base = numero(input.valor_base)
    if (base === null) return { erro: 'O valor base (sem IVA) é obrigatório.' }
    const taxa = numero(input.iva_taxa)
    const iva = numero(input.iva) ?? (taxa !== null ? Math.round(base * taxa) / 100 : 0)
    const total = numero(input.total) ?? Math.round((base + iva) * 100) / 100
    const retencao = numero(input.retencao) ?? 0
    const aReceber = numero(input.a_receber) ?? Math.round((total - retencao) * 100) / 100
    if (Math.abs(base + iva - total) > 0.05) return { erro: `Base (${base}) + IVA (${iva}) não dá o total (${total}). Corrige um dos valores.` }

    // Cliente: existente, ou cria um novo a partir do que foi lido
    let clienteId = texto(input.cliente_id)
    const tipo = input.tipo as TipoDoc
    if (!clienteId && tipo !== 'despesa' && texto(input.cliente_nome)) {
      const nif = texto(input.cliente_nif)?.replace(/\D/g, '') || null
      if (nif) {
        const { data: existente } = await supabase.from('clientes').select('id').eq('nif', nif).maybeSingle()
        clienteId = existente?.id ?? null
      }
      if (!clienteId) {
        const { data: mesmoNome } = await supabase.from('clientes').select('id').ilike('nome', texto(input.cliente_nome)!).limit(1)
        clienteId = mesmoNome?.[0]?.id ?? null
      }
      if (!clienteId) {
        const { data: novo, error } = await supabase
          .from('clientes')
          .insert({ nome: texto(input.cliente_nome), nif, morada: texto(input.cliente_morada) })
          .select('id')
          .single()
        if (error) return { erro: `Não consegui criar o cliente: ${error.message}` }
        clienteId = novo.id
      }
    }

    const estado = input.estado as EstadoDoc
    const linha = {
      tipo,
      numero: texto(input.numero),
      data: dataDoc,
      vencimento: data(input.vencimento),
      cliente_id: tipo === 'despesa' ? null : clienteId,
      projeto_id: tipo === 'despesa' ? null : texto(input.projeto_id),
      fornecedor: tipo === 'despesa' ? texto(input.fornecedor) : null,
      descricao: texto(input.descricao),
      valor_base: base,
      iva_taxa: taxa,
      iva,
      total,
      retencao,
      a_receber: aReceber,
      estado,
      pago_em: estado === 'pago' ? data(input.pago_em) ?? hojeIso() : null,
      ...(input.id
        ? {}
        : {
            ficheiro_path: texto(input.ficheiro_path),
            ficheiro_nome: texto(input.ficheiro_nome),
            ficheiro_hash: texto(input.ficheiro_hash),
            extracao: input.extracao ?? null,
          }),
    }

    if (input.id) {
      const { error } = await supabase.from('documentos').update(linha).eq('id', input.id)
      if (error) return { erro: `Não consegui guardar: ${error.message}` }
      atualizarTudo()
      return { id: input.id }
    }
    const { data: novo, error } = await supabase.from('documentos').insert(linha).select('id').single()
    if (error) {
      if (error.code === '23505') return { erro: 'Este ficheiro já foi carregado antes.' }
      return { erro: `Não consegui guardar: ${error.message}` }
    }
    atualizarTudo()
    return { id: novo.id }
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

export async function mudarEstado(id: string, estado: string): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()
    if (!(ESTADOS as readonly string[]).includes(estado)) return { erro: 'Estado inválido.' }
    const { error } = await supabase
      .from('documentos')
      .update({ estado, pago_em: estado === 'pago' ? hojeIso() : null })
      .eq('id', id)
    if (error) return { erro: error.message }
    atualizarTudo()
    return { id }
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

export async function apagarDocumento(id: string): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()
    const { data: doc, error: e1 } = await supabase.from('documentos').select('ficheiro_path').eq('id', id).single()
    if (e1) return { erro: e1.message }
    const { error } = await supabase.from('documentos').delete().eq('id', id)
    if (error) return { erro: error.message }
    if (doc?.ficheiro_path) {
      const { error: e2 } = await supabase.storage.from('documentos').remove([doc.ficheiro_path])
      if (e2) return { erro: `Documento apagado, mas o ficheiro ficou no storage: ${e2.message}` }
    }
    atualizarTudo()
    return {}
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

export async function descartarFicheiro(path: string): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()
    if (!path.startsWith('pendentes/')) return { erro: 'Só posso descartar ficheiros ainda não guardados.' }
    const { error } = await supabase.storage.from('documentos').remove([path])
    return error ? { erro: error.message } : {}
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

export async function linkFicheiro(path: string): Promise<{ url?: string; erro?: string }> {
  try {
    const supabase = await exigirSessao()
    const { data: d, error } = await supabase.storage.from('documentos').createSignedUrl(path, 300)
    return error ? { erro: error.message } : { url: d.signedUrl }
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

// ── Clientes ────────────────────────────────────────────────

export async function guardarCliente(fd: FormData): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()
    const id = texto(fd.get('id'))
    const nome = texto(fd.get('nome'))
    if (!nome) return { erro: 'O nome é obrigatório.' }
    const nif = texto(fd.get('nif'))?.replace(/\D/g, '') || null
    if (nif && nif.length !== 9) return { erro: 'O NIF tem de ter 9 dígitos.' }
    const linha = { nome, nif, morada: texto(fd.get('morada')), email: texto(fd.get('email')), telefone: texto(fd.get('telefone')), notas: texto(fd.get('notas')) }
    const q = id ? supabase.from('clientes').update(linha).eq('id', id).select('id').single() : supabase.from('clientes').insert(linha).select('id').single()
    const { data: r, error } = await q
    if (error) return { erro: error.code === '23505' ? 'Já existe um cliente com esse NIF.' : error.message }
    atualizarTudo()
    return { id: r.id }
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

export async function apagarCliente(id: string): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()
    const { error } = await supabase.from('clientes').delete().eq('id', id)
    if (error) return { erro: error.message }
    atualizarTudo()
  } catch (e) {
    return { erro: (e as Error).message }
  }
  redirect('/clientes')
}

// ── Projetos ────────────────────────────────────────────────

export async function guardarProjeto(fd: FormData): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()
    const id = texto(fd.get('id'))
    const nome = texto(fd.get('nome'))
    if (!nome) return { erro: 'O nome do projeto é obrigatório.' }
    const estado = texto(fd.get('estado')) ?? 'em_curso'
    if (!(ESTADOS_PROJETO as readonly string[]).includes(estado)) return { erro: 'Estado inválido.' }
    const linha = {
      nome,
      cliente_id: texto(fd.get('cliente_id')),
      valor_acordado: numero(fd.get('valor_acordado')),
      anuidade: numero(fd.get('anuidade')),
      inicio: data(fd.get('inicio')),
      proxima_renovacao: data(fd.get('proxima_renovacao')),
      estado,
      notas: texto(fd.get('notas')),
    }
    const q = id ? supabase.from('projetos').update(linha).eq('id', id).select('id').single() : supabase.from('projetos').insert(linha).select('id').single()
    const { data: r, error } = await q
    if (error) return { erro: error.message }
    atualizarTudo()
    return { id: r.id }
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

export async function apagarProjeto(id: string): Promise<Resposta> {
  try {
    const supabase = await exigirSessao()
    const { error } = await supabase.from('projetos').delete().eq('id', id)
    if (error) return { erro: error.message }
    atualizarTudo()
    return {}
  } catch (e) {
    return { erro: (e as Error).message }
  }
}

// ── Sessão ──────────────────────────────────────────────────

export async function entrar(_prev: Resposta | null, fd: FormData): Promise<Resposta> {
  const supabase = supabaseServidor()
  const { error } = await supabase.auth.signInWithPassword({
    email: String(fd.get('email') ?? ''),
    password: String(fd.get('password') ?? ''),
  })
  if (error) return { erro: error.message === 'Invalid login credentials' ? 'Email ou palavra-passe errados.' : error.message }
  redirect('/')
}

export async function sair() {
  const supabase = supabaseServidor()
  await supabase.auth.signOut()
  redirect('/login')
}
