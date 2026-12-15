/* Leitura por regras de notas de pagamento, faturas, recibos e
   orçamentos portugueses. Afinada nas notas de pagamento da webwhat?,
   mas funciona com a maioria dos documentos com rótulos habituais
   ("Valor base", "IVA (23%)", "Total", "Retenção na fonte"…).

   Nada aqui é inventado: o que não se encontra fica a null e o
   formulário de revisão pede-o. Os valores deduzidos por conta (ex.:
   total = base + IVA) vão para os avisos. */

import type { Celula, TextoPdf } from './pdf'
import { EXTRAIDO_VAZIO, type Extraido, type TipoDoc } from '../tipos'

const MESES: Record<string, number> = {
  janeiro: 1, fevereiro: 2, 'março': 3, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
}

/* "C L I E N T E" → "CLIENTE"; "A T R A N S F E R I R" → "A TRANSFERIR"
   (as palavras soletradas com espaços aparecem nos títulos espaçados). */
export function juntarEspacadas(s: string): string {
  return s.replace(/(?:(?<![\p{L}\d])\p{Lu}{1,3} ){2,}\p{Lu}{1,3}(?![\p{L}\d])/gu, (m) => m.replace(/ /g, ''))
}

function norm(s: string): string {
  return juntarEspacadas(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

const RE_VALOR = /([−–-])?\s*(\d{1,3}(?:[.  ]\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s*(?:€|eur\b)|(?:€|eur)\s*([−–-])?\s*(\d{1,3}(?:[.  ]\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/gi

export function lerEuro(txt: string): number | null {
  const v = valoresNaLinha(txt)
  return v.length ? v[v.length - 1] : null
}

function valoresNaLinha(txt: string): number[] {
  const out: number[] = []
  for (const m of txt.matchAll(RE_VALOR)) {
    const sinal = m[1] || m[3]
    const num = (m[2] || m[4]).replace(/[.  ]/g, '').replace(',', '.')
    const n = Number(num)
    if (Number.isFinite(n)) out.push(Math.abs(n) * (sinal ? 1 : 1)) // guardamos em absoluto; o sentido vem do rótulo
  }
  return out
}

function nifs(txt: string): string[] {
  const out: string[] = []
  for (const m of txt.matchAll(/\b(?:NIF|NIPC|Contribuinte|NIF\/NIPC|VAT|PT)\s*(?:n\.?\s*[ºo°]\s*)?[:.]?\s*(?:PT)?\s*(\d{3}\s?\d{3}\s?\d{3})\b/gi)) {
    out.push(m[1].replace(/\s/g, ''))
  }
  return out
}

function lerData(txt: string): string | null {
  const t = norm(txt)
  let m = t.match(/\b(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+(?:de\s+)?(\d{4})\b/)
  if (m) return iso(+m[3], MESES[m[2]], +m[1])
  m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (m) return iso(+m[1], +m[2], +m[3])
  m = t.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/)
  if (m) return iso(+m[3], +m[2], +m[1])
  return null
}

function iso(a: number, m: number, d: number): string | null {
  if (a < 2000 || a > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

const r2 = (n: number) => Math.round(n * 100) / 100

/* Rótulos de cada valor. A ordem importa: o primeiro que bate ganha. */
const ROTULOS: Array<[keyof Extraido, RegExp, RegExp?]> = [
  ['retencao', /retenc[ao]o|irs retido/],
  ['a_receber', /valor a transferir|a ?transferir|valor a pagar|valor a receber|montante a pagar|total a pagar|amount due/],
  ['total', /total com iva|total \(com iva\)|total documento|total da fatura|total geral|^total\b(?! iva| s\/| sem| liquido| iliquido)|total \(eur\)|grand total/],
  ['iva', /^(?:total )?iva\b|\biva (?:a|à) taxa|\biva \(|^vat\b|^tax\b/],
  ['valor_base', /valor base|valor do servico|subtotal|incidencia|base tributavel|total iliquido|total liquido|valor sem iva|total s\/ iva|total sem iva/],
]

export function lerHeuristica(pdf: TextoPdf, meuNif: string): { campos: Extraido; avisos: string[] } {
  const campos: Extraido = { ...EXTRAIDO_VAZIO }
  const avisos: string[] = []
  const linhas = pdf.linhas
  const tudo = linhas.join('\n')
  const tudoN = norm(tudo)

  // ── Tipo ────────────────────────────────────────────────
  const nifsDoc = nifs(tudo)
  const emitidoPorMim = nifsDoc.length > 0 && nifsDoc[0] === meuNif
  const souCliente = !emitidoPorMim && nifsDoc.includes(meuNif)
  let tipo: TipoDoc | null = null
  if (/nota de pagamento/.test(tudoN)) tipo = 'nota_pagamento'
  else if (/orcamento|proposta (comercial|de orcamento)/.test(tudoN)) tipo = 'orcamento'
  else if (/fatura[- ]?recibo|fatura|factura|invoice/.test(tudoN)) tipo = 'fatura'
  else if (/recibo|receipt/.test(tudoN)) tipo = 'recibo'
  if (souCliente || (tipo && !emitidoPorMim && /invoice|receipt/.test(tudoN))) tipo = 'despesa'
  campos.tipo = tipo

  // ── Número ──────────────────────────────────────────────
  const num = tudo.match(/\b(NP|ORC|ORÇ|OR|FT|FR|FS|RC|RG|NC|ND)\s*[-.]?\s*([A-Z0-9]*\s*)?(\d{4})\s*\/\s*(\d+)\b/i)
  if (num) campos.numero = `${num[1].toUpperCase()} ${num[3]}/${num[4]}`
  else {
    const alt = tudo.match(/\b(?:n\.?\s*[ºo°]|n[uú]mero|invoice (?:no\.?|number|#))\s*[:.]?\s*([A-Z0-9][A-Z0-9/\-.]{2,})/i)
    if (alt) campos.numero = alt[1]
  }

  // ── Datas ───────────────────────────────────────────────
  for (const l of linhas) {
    const ln = norm(l)
    const d = lerData(l)
    if (!d) continue
    if (/vencimento|data limite|valid[oa] ate|validade|due date|pagar ate/.test(ln)) {
      campos.vencimento ??= d
    } else campos.data ??= d
  }

  // ── Valores ─────────────────────────────────────────────
  const vistos = new Set<string>()
  for (let i = 0; i < linhas.length; i++) {
    const ln = norm(linhas[i]).trim()
    for (const [campo, re] of ROTULOS) {
      if (vistos.has(campo) || !re.test(ln)) continue
      // valor na própria linha, senão na seguinte (rótulo em cima, valor em baixo)
      let v = lerEuro(linhas[i])
      if (v === null && i + 1 < linhas.length && !ROTULOS.some(([, r]) => r.test(norm(linhas[i + 1])))) v = lerEuro(linhas[i + 1])
      if (v === null) continue
      ;(campos[campo] as number) = v
      vistos.add(campo)
      if (campo === 'iva') {
        const t = ln.match(/(\d{1,2})\s*%/)
        if (t) campos.iva_taxa = +t[1]
      }
      break
    }
  }
  if (campos.iva_taxa === null) {
    const t = tudoN.match(/iva[^\n%]{0,20}?(\d{1,2})\s*%/)
    if (t) campos.iva_taxa = +t[1]
  }

  // Completar por conta o que faltar — e dizê-lo.
  const deduzidos: string[] = []
  if (campos.valor_base === null && campos.total !== null && campos.iva !== null) { campos.valor_base = r2(campos.total - campos.iva); deduzidos.push('valor base') }
  if (campos.valor_base === null && campos.total !== null && campos.iva_taxa !== null) { campos.valor_base = r2(campos.total / (1 + campos.iva_taxa / 100)); deduzidos.push('valor base') }
  if (campos.iva === null && campos.valor_base !== null && campos.iva_taxa !== null) { campos.iva = r2((campos.valor_base * campos.iva_taxa) / 100); deduzidos.push('IVA') }
  if (campos.total === null && campos.valor_base !== null && campos.iva !== null) { campos.total = r2(campos.valor_base + campos.iva); deduzidos.push('total') }
  if (campos.a_receber === null && campos.total !== null) { campos.a_receber = r2(campos.total - (campos.retencao ?? 0)); deduzidos.push('valor a receber') }
  if (deduzidos.length) avisos.push(`Calculado por conta (não estava no documento): ${deduzidos.join(', ')}.`)

  if (campos.valor_base !== null && campos.iva !== null && campos.total !== null && Math.abs(campos.valor_base + campos.iva - campos.total) > 0.02) {
    avisos.push(`Os valores não batem certo: base ${campos.valor_base} + IVA ${campos.iva} ≠ total ${campos.total}.`)
  }

  // ── Cliente / fornecedor ────────────────────────────────
  const outros = nifsDoc.filter((n) => n !== meuNif)
  if (tipo === 'despesa') {
    campos.cliente_nif = outros[0] ?? null
    campos.fornecedor = primeiraLinhaComLetras(pdf.celulas)
  } else {
    campos.cliente_nif = outros[0] ?? null
    const bloco = blocoCliente(pdf.celulas)
    if (bloco) {
      campos.cliente_nome = bloco.nome
      campos.cliente_morada = bloco.morada
      // o NIF dentro do bloco do cliente é o mais fiável
      if (bloco.nif && bloco.nif !== meuNif) campos.cliente_nif = bloco.nif
    }
  }

  // ── Descrição ───────────────────────────────────────────
  campos.descricao = descricao(pdf.celulas)

  return { campos, avisos }
}

function primeiraLinhaComLetras(celulas: Celula[]): string | null {
  const c = celulas.find((c) => /\p{L}{3,}/u.test(c.texto) && !/fatura|invoice|recibo|receipt|original|duplicado/i.test(c.texto))
  return c ? c.texto.slice(0, 120) : null
}

function eRotulo(t: string): boolean {
  const n = norm(t)
  return ROTULOS.some(([, re]) => re.test(n)) || /^(descricao|valor|qtd|quantidade|preco|emitente|cliente)\b/.test(n)
}

function blocoCliente(celulas: Celula[]): { nome: string | null; morada: string | null; nif: string | null } | null {
  const i = celulas.findIndex((c) => /^(cliente|adquirente|exmo\.?\(?s?\)?\.? sr|destinatario|faturar a)\b/.test(norm(c.texto).trim()))
  if (i < 0) return null
  const ancora = celulas[i]
  // células por baixo, na mesma coluna (±40pt), até ao NIF
  const abaixo = celulas
    .filter((c) => c.pagina === ancora.pagina && c.y > ancora.y + 2 && c.y < ancora.y + 120 && Math.abs(c.x - ancora.x) < 40)
    .sort((a, b) => a.y - b.y)
  const nome = abaixo[0] && !/\b(nif|nipc)\b/i.test(abaixo[0].texto) ? abaixo[0].texto : null
  const morada: string[] = []
  let nif: string | null = null
  for (const c of abaixo.slice(1)) {
    if (/\b(nif|nipc|contribuinte)\b/i.test(c.texto)) {
      nif = nifs(c.texto)[0] ?? null
      break
    }
    if (morada.length < 3) morada.push(c.texto)
  }
  return { nome, morada: morada.length ? morada.join(', ') : null, nif }
}

function descricao(celulas: Celula[]): string | null {
  const h = celulas.findIndex((c) => /^descricao\b/.test(norm(c.texto).trim()))
  if (h < 0) return null
  // 1) bloco de texto entre o NIF do cliente e o cabeçalho da tabela
  const nifIdx = celulas.slice(0, h).map((c) => /\b(nif|nipc)\b/i.test(c.texto)).lastIndexOf(true)
  const entre = celulas
    .slice(nifIdx + 1, h)
    .filter((c) => /\p{L}{3,}/u.test(c.texto) && !eRotulo(c.texto) && !/^(descritivo|detalhe|servicos?)$/.test(norm(c.texto).trim()))
  if (entre.length) return limparDescricao(entre[0].texto)
  // 2) primeira linha da tabela que não seja rótulo de valores
  const dep = celulas
    .slice(h + 1)
    .find((c) => c.y > celulas[h].y + 2 && !eRotulo(c.texto) && /\p{L}{3,}/u.test(c.texto) && !/^valor$/i.test(c.texto))
  return dep ? limparDescricao(dep.texto) : null
}

function limparDescricao(t: string): string {
  return t.replace(RE_VALOR, '').replace(/\s+/g, ' ').trim().slice(0, 240) || t
}
