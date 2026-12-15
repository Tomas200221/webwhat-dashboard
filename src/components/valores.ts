import type { DocumentoInput } from '@/app/acoes'
import { ESTADO_INICIAL, type Documento, type ResultadoExtracao } from '@/lib/tipos'
import { paraCampo } from '@/lib/numeros'
import { NOVO_CLIENTE, VALORES_VAZIOS, type Valores } from './FormDocumento'
import { hojeIso } from '@/lib/formato'

export function valoresDeExtracao(r: ResultadoExtracao): Valores {
  const c = r.campos
  return {
    ...VALORES_VAZIOS,
    tipo: c.tipo ?? '',
    estado: c.tipo ? ESTADO_INICIAL[c.tipo] : 'pendente',
    numero: c.numero ?? '',
    data: c.data ?? hojeIso(),
    vencimento: c.vencimento ?? '',
    cliente_id: r.cliente_id ?? (c.cliente_nome ? NOVO_CLIENTE : ''),
    cliente_nome: c.cliente_nome ?? '',
    cliente_nif: c.cliente_nif ?? '',
    cliente_morada: c.cliente_morada ?? '',
    projeto_id: r.projeto_id ?? '',
    fornecedor: c.fornecedor ?? '',
    descricao: c.descricao ?? '',
    valor_base: paraCampo(c.valor_base),
    iva_taxa: paraCampo(c.iva_taxa ?? (c.iva === 0 ? 0 : 23)),
    iva: paraCampo(c.iva),
    total: paraCampo(c.total),
    retencao: paraCampo(c.retencao),
    a_receber: paraCampo(c.a_receber),
  }
}

export function valoresDeDocumento(d: Documento): Valores {
  return {
    ...VALORES_VAZIOS,
    tipo: d.tipo,
    estado: d.estado,
    numero: d.numero ?? '',
    data: d.data,
    vencimento: d.vencimento ?? '',
    cliente_id: d.cliente_id ?? '',
    projeto_id: d.projeto_id ?? '',
    fornecedor: d.fornecedor ?? '',
    descricao: d.descricao ?? '',
    valor_base: paraCampo(d.valor_base),
    iva_taxa: paraCampo(d.iva_taxa),
    iva: paraCampo(d.iva),
    total: paraCampo(d.total),
    retencao: paraCampo(d.retencao),
    a_receber: paraCampo(d.a_receber),
  }
}

export function paraInput(v: Valores, extra: Partial<DocumentoInput> = {}): DocumentoInput {
  const novo = v.cliente_id === NOVO_CLIENTE
  return {
    tipo: v.tipo,
    estado: v.estado,
    numero: v.numero,
    data: v.data,
    vencimento: v.vencimento || null,
    cliente_id: novo ? null : v.cliente_id || null,
    cliente_nome: novo ? v.cliente_nome : null,
    cliente_nif: novo ? v.cliente_nif : null,
    cliente_morada: novo ? v.cliente_morada : null,
    projeto_id: v.projeto_id || null,
    fornecedor: v.fornecedor,
    descricao: v.descricao,
    valor_base: v.valor_base,
    iva_taxa: v.iva_taxa,
    iva: v.iva,
    total: v.total,
    retencao: v.retencao,
    a_receber: v.a_receber,
    ...extra,
  }
}
