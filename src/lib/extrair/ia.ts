/* Leitura por IA (Claude) — opcional. Só corre se ANTHROPIC_API_KEY
   estiver definida. Serve para o que as regras não apanham: fotografias
   de talões, digitalizações e faturas de fornecedores com formatos
   estranhos. Lê o ficheiro original (PDF ou imagem), não o texto. */

import 'server-only'
import { EXTRAIDO_VAZIO, TIPOS, type Extraido } from '../tipos'

const MODELO = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5'

export function iaDisponivel(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY)
}

const INSTRUCOES = (meuNif: string) => `Vais ler um documento comercial português (ou estrangeiro) e devolver SÓ um objeto JSON, sem texto à volta.

Contexto: eu sou Tomás Custódio Rodrigues, NIF ${meuNif}, marca "webwhat?" (desenvolvimento web).
- Se o documento foi emitido por mim (o meu NIF está como emitente), "tipo" é um de: "nota_pagamento", "fatura", "recibo", "orcamento", e o cliente é a outra entidade.
- Se fui eu a pagar (fatura de um fornecedor, subscrição, domínio, alojamento), "tipo" é "despesa", e "fornecedor" é quem emitiu.

Campos (null quando não estiver no documento — nunca inventes):
{
  "tipo": string,
  "numero": string | null,          // ex.: "NP 2026/002", "FT A/123"
  "data": "AAAA-MM-DD" | null,      // data de emissão
  "vencimento": "AAAA-MM-DD" | null,// vencimento ou validade do orçamento
  "cliente_nome": string | null,
  "cliente_nif": string | null,     // 9 dígitos sem espaços
  "cliente_morada": string | null,
  "fornecedor": string | null,
  "descricao": string | null,       // uma linha: o que foi vendido/comprado
  "valor_base": number | null,      // sem IVA, em euros
  "iva_taxa": number | null,        // ex.: 23
  "iva": number | null,
  "total": number | null,           // com IVA
  "retencao": number | null,        // retenção na fonte de IRS (positivo)
  "a_receber": number | null        // valor efetivamente a transferir/pagar
}
Números com ponto decimal (2350.5), sem símbolo de moeda.`

export async function lerComIa(bytes: Uint8Array, mime: string, meuNif: string): Promise<Extraido> {
  const chave = process.env.ANTHROPIC_API_KEY
  if (!chave) throw new Error('ANTHROPIC_API_KEY não definida')

  const base64 = Buffer.from(bytes).toString('base64')
  const bloco =
    mime === 'application/pdf'
      ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: base64 } }
      : { type: 'image', source: { type: 'base64', media_type: mime, data: base64 } }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': chave,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODELO,
      max_tokens: 1200,
      messages: [{ role: 'user', content: [bloco, { type: 'text', text: INSTRUCOES(meuNif) }] }],
    }),
    signal: AbortSignal.timeout(45_000),
  })

  if (!res.ok) {
    const corpo = await res.text().catch(() => '')
    throw new Error(`API da Anthropic respondeu ${res.status}: ${corpo.slice(0, 300)}`)
  }
  const json = (await res.json()) as { content?: Array<{ type: string; text?: string }> }
  const texto = json.content?.find((c) => c.type === 'text')?.text ?? ''
  const m = texto.match(/\{[\s\S]*\}/)
  if (!m) throw new Error('A IA não devolveu JSON: ' + texto.slice(0, 200))

  const bruto = JSON.parse(m[0]) as Record<string, unknown>
  const out: Extraido = { ...EXTRAIDO_VAZIO }
  const txt = (k: string) => (typeof bruto[k] === 'string' && (bruto[k] as string).trim() ? (bruto[k] as string).trim() : null)
  const num = (k: string) => {
    const v = bruto[k]
    const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(',', '.')) : NaN
    return Number.isFinite(n) ? Math.abs(n) : null
  }
  const data = (k: string) => {
    const v = txt(k)
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
  }
  const tipo = txt('tipo')
  out.tipo = tipo && (TIPOS as readonly string[]).includes(tipo) ? (tipo as Extraido['tipo']) : null
  out.numero = txt('numero')
  out.data = data('data')
  out.vencimento = data('vencimento')
  out.cliente_nome = txt('cliente_nome')
  out.cliente_nif = txt('cliente_nif')?.replace(/\D/g, '') || null
  out.cliente_morada = txt('cliente_morada')
  out.fornecedor = txt('fornecedor')
  out.descricao = txt('descricao')
  out.valor_base = num('valor_base')
  out.iva_taxa = num('iva_taxa')
  out.iva = num('iva')
  out.total = num('total')
  out.retencao = num('retencao')
  out.a_receber = num('a_receber')
  return out
}
