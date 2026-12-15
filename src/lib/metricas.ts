/* Todas as contas da dashboard num só sítio. Recebe os documentos,
   projetos e clientes e devolve números prontos a mostrar.

   Regras:
   - Receita = notas de pagamento + faturas (o recibo é comprovativo e
     não conta, senão duplicava). Cancelados não contam.
   - "Faturado" é sempre SEM IVA — o IVA não é teu, é do Estado.
   - "Recebido / Por receber" usa o valor a transferir (o que entra na
     conta, já descontada a retenção na fonte).
   - IVA a entregar = IVA liquidado nas tuas notas/faturas − IVA das
     despesas. É uma estimativa para te orientares, não a declaração. */

import { TIPOS_RECEITA, type Cliente, type Documento, type Projeto } from './tipos'
import { diasAte } from './formato'

const r2 = (n: number) => Math.round(n * 100) / 100
const n = (v: unknown) => (typeof v === 'number' ? v : Number(v ?? 0)) || 0

export function normalizar(d: Documento): Documento {
  return {
    ...d,
    valor_base: n(d.valor_base),
    iva: n(d.iva),
    total: n(d.total),
    retencao: n(d.retencao),
    a_receber: n(d.a_receber),
    iva_taxa: d.iva_taxa === null ? null : n(d.iva_taxa),
  }
}

export interface Metricas {
  ano: number
  faturado: number
  faturadoAnoAnterior: number
  recebido: number
  porReceber: number
  porReceberQtd: number
  atrasados: number
  despesas: number
  resultado: number
  ivaLiquidado: number
  ivaDedutivel: number
  ivaEntregar: number
  irsRetido: number
  orcAbertoValor: number
  orcAbertoQtd: number
  orcAceites: number
  orcRecusados: number
  taxaAceitacao: number | null
  porFaturar: number
  anuidadesAno: number
  meses: Array<{ mes: number; pago: number; pendente: number; despesas: number }>
  trimestres: Array<{ t: number; ivaLiq: number; ivaDed: number; irs: number; faturado: number }>
  porCliente: Array<{ id: string | null; nome: string; faturado: number; pendente: number }>
  projetos: Array<{ p: Projeto; cliente: string | null; faturado: number; falta: number; pct: number; diasRenovacao: number | null }>
  pendentes: Documento[]
  renovacoes: Array<{ p: Projeto; cliente: string | null; dias: number }>
  avisos: string[]
}

export function calcular(docsTodos: Documento[], projetos: Projeto[], clientes: Cliente[], ano: number): Metricas {
  const docs = docsTodos.map(normalizar)
  const nomeCliente = new Map(clientes.map((c) => [c.id, c.nome]))
  const doAno = docs.filter((d) => d.data.startsWith(String(ano)) && d.estado !== 'cancelado')
  const receita = doAno.filter((d) => TIPOS_RECEITA.includes(d.tipo))
  const despesasDocs = doAno.filter((d) => d.tipo === 'despesa')
  const orc = doAno.filter((d) => d.tipo === 'orcamento')

  const soma = (l: Documento[], k: 'valor_base' | 'iva' | 'a_receber' | 'retencao') => r2(l.reduce((s, d) => s + d[k], 0))

  const faturado = soma(receita, 'valor_base')
  const faturadoAnoAnterior = soma(
    docs.filter((d) => d.data.startsWith(String(ano - 1)) && d.estado !== 'cancelado' && TIPOS_RECEITA.includes(d.tipo)),
    'valor_base',
  )
  const pagos = receita.filter((d) => d.estado === 'pago')
  // pendentes de qualquer ano (uma nota de dezembro paga em janeiro continua a contar)
  const pendentes = docs
    .filter((d) => TIPOS_RECEITA.includes(d.tipo) && d.estado === 'pendente')
    .sort((a, b) => a.data.localeCompare(b.data))
  const hoje = new Date()
  const atrasados = pendentes.filter((d) => (d.vencimento ? diasAte(d.vencimento, hoje) < 0 : diasAte(d.data, hoje) < -30)).length

  const despesas = soma(despesasDocs, 'valor_base')
  const ivaLiquidado = soma(receita, 'iva')
  const ivaDedutivel = soma(despesasDocs, 'iva')
  const orcAceites = orc.filter((d) => d.estado === 'aceite').length
  const orcRecusados = orc.filter((d) => d.estado === 'recusado' || d.estado === 'expirado').length
  const orcAbertos = orc.filter((d) => d.estado === 'pendente')

  // ── por mês / trimestre
  const meses = Array.from({ length: 12 }, (_, mes) => ({ mes, pago: 0, pendente: 0, despesas: 0 }))
  const trimestres = Array.from({ length: 4 }, (_, t) => ({ t: t + 1, ivaLiq: 0, ivaDed: 0, irs: 0, faturado: 0 }))
  for (const d of receita) {
    const m = +d.data.slice(5, 7) - 1
    if (d.estado === 'pago') meses[m].pago += d.valor_base
    else meses[m].pendente += d.valor_base
    const t = trimestres[Math.floor(m / 3)]
    t.ivaLiq += d.iva
    t.irs += d.retencao
    t.faturado += d.valor_base
  }
  for (const d of despesasDocs) {
    const m = +d.data.slice(5, 7) - 1
    meses[m].despesas += d.valor_base
    trimestres[Math.floor(m / 3)].ivaDed += d.iva
  }
  for (const m of meses) { m.pago = r2(m.pago); m.pendente = r2(m.pendente); m.despesas = r2(m.despesas) }
  for (const t of trimestres) { t.ivaLiq = r2(t.ivaLiq); t.ivaDed = r2(t.ivaDed); t.irs = r2(t.irs); t.faturado = r2(t.faturado) }

  // ── por cliente
  const pc = new Map<string, { id: string | null; nome: string; faturado: number; pendente: number }>()
  for (const d of receita) {
    const k = d.cliente_id ?? '—'
    const e = pc.get(k) ?? { id: d.cliente_id, nome: d.cliente_id ? nomeCliente.get(d.cliente_id) ?? 'Cliente' : 'Sem cliente', faturado: 0, pendente: 0 }
    e.faturado += d.valor_base
    if (d.estado === 'pendente') e.pendente += d.valor_base
    pc.set(k, e)
  }
  const porCliente = [...pc.values()].map((e) => ({ ...e, faturado: r2(e.faturado), pendente: r2(e.pendente) })).sort((a, b) => b.faturado - a.faturado)

  // ── projetos (todo o histórico, não só o ano)
  const projetosInfo = projetos
    .filter((p) => p.estado !== 'cancelado')
    .map((p) => {
      const faturadoP = r2(
        docs.filter((d) => d.projeto_id === p.id && TIPOS_RECEITA.includes(d.tipo) && d.estado !== 'cancelado').reduce((s, d) => s + d.valor_base, 0),
      )
      const acordado = n(p.valor_acordado)
      return {
        p,
        cliente: p.cliente_id ? nomeCliente.get(p.cliente_id) ?? null : null,
        faturado: faturadoP,
        falta: acordado ? r2(Math.max(0, acordado - faturadoP)) : 0,
        pct: acordado ? Math.min(1, faturadoP / acordado) : 0,
        diasRenovacao: p.proxima_renovacao ? diasAte(p.proxima_renovacao, hoje) : null,
      }
    })
    .sort((a, b) => b.falta - a.falta)
  const porFaturar = r2(projetosInfo.filter((x) => x.p.estado !== 'proposta').reduce((s, x) => s + x.falta, 0))
  const anuidadesAno = r2(projetos.filter((p) => p.estado !== 'cancelado' && p.estado !== 'proposta').reduce((s, p) => s + n(p.anuidade), 0))
  const renovacoes = projetosInfo
    .filter((x) => x.diasRenovacao !== null && x.diasRenovacao <= 60 && n(x.p.anuidade) > 0)
    .map((x) => ({ p: x.p, cliente: x.cliente, dias: x.diasRenovacao! }))
    .sort((a, b) => a.dias - b.dias)

  // ── avisos
  const avisos: string[] = []
  const porNumero = new Map<string, Documento[]>()
  for (const d of doAno) {
    if (!d.numero || d.tipo === 'despesa') continue
    const k = `${d.tipo}|${d.numero}`
    porNumero.set(k, [...(porNumero.get(k) ?? []), d])
  }
  for (const [, l] of porNumero) {
    if (l.length > 1) {
      const quem = l.map((d) => (d.cliente_id ? nomeCliente.get(d.cliente_id) : 'sem cliente')).join(' e ')
      avisos.push(`O número ${l[0].numero} está repetido em ${l.length} documentos (${quem}). A numeração deve ser única e sequencial.`)
    }
  }
  const semCliente = receita.filter((d) => !d.cliente_id).length
  if (semCliente) avisos.push(`${semCliente} documento(s) de receita sem cliente associado.`)
  if (atrasados) avisos.push(`${atrasados} pagamento(s) em atraso (vencidos, ou com mais de 30 dias sem vencimento definido).`)
  for (const r of renovacoes) {
    if (r.dias < 0) avisos.push(`A anuidade de "${r.p.nome}" devia ter sido renovada há ${-r.dias} dia(s).`)
  }
  const semProjeto = receita.filter((d) => !d.projeto_id && d.cliente_id && projetos.some((p) => p.cliente_id === d.cliente_id)).length
  if (semProjeto) avisos.push(`${semProjeto} documento(s) de clientes com projeto mas sem projeto associado — o "por faturar" pode estar errado.`)

  return {
    ano,
    faturado,
    faturadoAnoAnterior,
    recebido: soma(pagos, 'a_receber'),
    porReceber: soma(pendentes, 'a_receber'),
    porReceberQtd: pendentes.length,
    atrasados,
    despesas,
    resultado: r2(faturado - despesas),
    ivaLiquidado,
    ivaDedutivel,
    ivaEntregar: r2(ivaLiquidado - ivaDedutivel),
    irsRetido: soma(receita, 'retencao'),
    orcAbertoValor: soma(orcAbertos, 'valor_base'),
    orcAbertoQtd: orcAbertos.length,
    orcAceites,
    orcRecusados,
    taxaAceitacao: orcAceites + orcRecusados ? orcAceites / (orcAceites + orcRecusados) : null,
    porFaturar,
    anuidadesAno,
    meses,
    trimestres,
    porCliente,
    projetos: projetosInfo,
    pendentes,
    renovacoes,
    avisos,
  }
}
