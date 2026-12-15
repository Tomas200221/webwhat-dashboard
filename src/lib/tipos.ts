export const TIPOS = ['nota_pagamento', 'fatura', 'recibo', 'orcamento', 'despesa'] as const
export type TipoDoc = (typeof TIPOS)[number]

export const ESTADOS = ['pendente', 'pago', 'aceite', 'recusado', 'expirado', 'cancelado'] as const
export type EstadoDoc = (typeof ESTADOS)[number]

export const ESTADOS_PROJETO = ['proposta', 'em_curso', 'entregue', 'cancelado'] as const
export type EstadoProjeto = (typeof ESTADOS_PROJETO)[number]

export const NOME_TIPO: Record<TipoDoc, string> = {
  nota_pagamento: 'Nota de pagamento',
  fatura: 'Fatura',
  recibo: 'Recibo',
  orcamento: 'Orçamento',
  despesa: 'Despesa',
}

export const NOME_ESTADO: Record<EstadoDoc, string> = {
  pendente: 'Pendente',
  pago: 'Pago',
  aceite: 'Aceite',
  recusado: 'Recusado',
  expirado: 'Expirado',
  cancelado: 'Cancelado',
}

export const NOME_ESTADO_PROJETO: Record<EstadoProjeto, string> = {
  proposta: 'Proposta',
  em_curso: 'Em curso',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

/* Estados que fazem sentido para cada tipo de documento. */
export const ESTADOS_POR_TIPO: Record<TipoDoc, EstadoDoc[]> = {
  nota_pagamento: ['pendente', 'pago', 'cancelado'],
  fatura: ['pendente', 'pago', 'cancelado'],
  recibo: ['pago', 'cancelado'],
  orcamento: ['pendente', 'aceite', 'recusado', 'expirado'],
  despesa: ['pendente', 'pago', 'cancelado'],
}

export const ESTADO_INICIAL: Record<TipoDoc, EstadoDoc> = {
  nota_pagamento: 'pendente',
  fatura: 'pendente',
  recibo: 'pago',
  orcamento: 'pendente',
  despesa: 'pago',
}

/* Só estes tipos contam como receita. O recibo é o comprovativo de um
   pagamento que já está numa nota ou fatura — contá-lo duplicava. */
export const TIPOS_RECEITA: TipoDoc[] = ['nota_pagamento', 'fatura']

export interface Cliente {
  id: string
  nome: string
  nif: string | null
  morada: string | null
  email: string | null
  telefone: string | null
  notas: string | null
  created_at: string
}

export interface Projeto {
  id: string
  cliente_id: string | null
  nome: string
  valor_acordado: number | null
  anuidade: number | null
  inicio: string | null
  proxima_renovacao: string | null
  estado: EstadoProjeto
  notas: string | null
  created_at: string
}

export interface Documento {
  id: string
  tipo: TipoDoc
  numero: string | null
  data: string
  vencimento: string | null
  cliente_id: string | null
  projeto_id: string | null
  fornecedor: string | null
  descricao: string | null
  valor_base: number
  iva_taxa: number | null
  iva: number
  total: number
  retencao: number
  a_receber: number
  estado: EstadoDoc
  pago_em: string | null
  ficheiro_path: string | null
  ficheiro_nome: string | null
  ficheiro_hash: string | null
  extracao: unknown
  created_at: string
}

/* O que a leitura automática de um ficheiro devolve. Tudo opcional: o
   que não se conseguiu ler fica a null e o formulário pede-o. */
export interface Extraido {
  tipo: TipoDoc | null
  numero: string | null
  data: string | null
  vencimento: string | null
  cliente_nome: string | null
  cliente_nif: string | null
  cliente_morada: string | null
  fornecedor: string | null
  descricao: string | null
  valor_base: number | null
  iva_taxa: number | null
  iva: number | null
  total: number | null
  retencao: number | null
  a_receber: number | null
}

export const EXTRAIDO_VAZIO: Extraido = {
  tipo: null, numero: null, data: null, vencimento: null,
  cliente_nome: null, cliente_nif: null, cliente_morada: null, fornecedor: null,
  descricao: null, valor_base: null, iva_taxa: null, iva: null, total: null,
  retencao: null, a_receber: null,
}

export interface ResultadoExtracao {
  campos: Extraido
  metodo: 'ia' | 'texto' | 'nenhum'
  avisos: string[]
  cliente_id: string | null // cliente já existente com o mesmo NIF/nome
  projeto_id: string | null
  duplicado: { id: string; numero: string | null } | null
}
