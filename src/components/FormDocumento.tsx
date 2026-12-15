'use client'

/* Formulário controlado de um documento. Usado na revisão depois de
   carregar um ficheiro e na página de edição. Ao mexer no valor base,
   na taxa de IVA ou na retenção, o IVA, o total e o valor a receber
   são recalculados; podes sempre corrigi-los à mão a seguir. */

import { ESTADOS_POR_TIPO, ESTADO_INICIAL, NOME_ESTADO, NOME_TIPO, TIPOS, type Cliente, type Projeto, type TipoDoc } from '@/lib/tipos'
import { lerNumero, paraCampo } from '@/lib/numeros'
import { euro } from '@/lib/formato'

export const NOVO_CLIENTE = '__novo__'

export type Valores = {
  tipo: string
  estado: string
  numero: string
  data: string
  vencimento: string
  cliente_id: string // '' | id | NOVO_CLIENTE
  cliente_nome: string
  cliente_nif: string
  cliente_morada: string
  projeto_id: string
  fornecedor: string
  descricao: string
  valor_base: string
  iva_taxa: string
  iva: string
  total: string
  retencao: string
  a_receber: string
}

export const VALORES_VAZIOS: Valores = {
  tipo: '', estado: '', numero: '', data: '', vencimento: '', cliente_id: '', cliente_nome: '', cliente_nif: '',
  cliente_morada: '', projeto_id: '', fornecedor: '', descricao: '', valor_base: '', iva_taxa: '23', iva: '',
  total: '', retencao: '', a_receber: '',
}

const r2 = (n: number) => Math.round(n * 100) / 100

function recalcular(v: Valores): Valores {
  const base = lerNumero(v.valor_base)
  if (base === null) return v
  const taxa = lerNumero(v.iva_taxa) ?? 0
  const iva = r2((base * taxa) / 100)
  const total = r2(base + iva)
  const ret = lerNumero(v.retencao) ?? 0
  return { ...v, iva: paraCampo(iva), total: paraCampo(total), a_receber: paraCampo(r2(total - ret)) }
}

export function faltas(v: Valores): string[] {
  const f: string[] = []
  if (!v.tipo) f.push('tipo')
  if (!v.data) f.push('data')
  if (lerNumero(v.valor_base) === null) f.push('valor base')
  if (v.tipo && v.tipo !== 'despesa' && !v.cliente_id) f.push('cliente')
  if (v.cliente_id === NOVO_CLIENTE && !v.cliente_nome.trim()) f.push('nome do cliente')
  return f
}

export default function FormDocumento({
  valores: v,
  onChange,
  clientes,
  projetos,
  idPrefixo,
}: {
  valores: Valores
  onChange: (v: Valores) => void
  clientes: Cliente[]
  projetos: Projeto[]
  idPrefixo: string
}) {
  const set = (k: keyof Valores, val: string, recalc = false) => {
    let novo = { ...v, [k]: val }
    if (k === 'tipo') {
      const t = val as TipoDoc
      if (t && !ESTADOS_POR_TIPO[t].includes(v.estado as never)) novo.estado = ESTADO_INICIAL[t]
    }
    if (k === 'cliente_id') novo.projeto_id = ''
    if (recalc) novo = recalcular(novo)
    onChange(novo)
  }
  const id = (k: string) => `${idPrefixo}-${k}`
  const tipo = v.tipo as TipoDoc | ''
  const despesa = tipo === 'despesa'
  const projetosCliente = projetos.filter((p) => p.cliente_id === v.cliente_id && p.estado !== 'cancelado')
  const base = lerNumero(v.valor_base), iva = lerNumero(v.iva), total = lerNumero(v.total)
  const naoBate = base !== null && iva !== null && total !== null && Math.abs(base + iva - total) > 0.05
  const vazio = (cond: boolean) => (cond ? 'vazio' : undefined)

  return (
    <div className="grelha-form">
      <label className="campo" htmlFor={id('tipo')}>
        <span>Tipo</span>
        <select id={id('tipo')} value={v.tipo} onChange={(e) => set('tipo', e.target.value)} className={vazio(!v.tipo)}>
          <option value="">Escolher…</option>
          {TIPOS.map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}
        </select>
      </label>
      <label className="campo" htmlFor={id('numero')}>
        <span>Número</span>
        <input id={id('numero')} value={v.numero} onChange={(e) => set('numero', e.target.value)} placeholder="NP 2026/003" />
      </label>
      <label className="campo" htmlFor={id('data')}>
        <span>Data</span>
        <input id={id('data')} type="date" value={v.data} onChange={(e) => set('data', e.target.value)} className={vazio(!v.data)} />
      </label>
      <label className="campo" htmlFor={id('vencimento')}>
        <span>{tipo === 'orcamento' ? 'Válido até' : 'Vencimento'}</span>
        <input id={id('vencimento')} type="date" value={v.vencimento} onChange={(e) => set('vencimento', e.target.value)} />
      </label>
      <label className="campo" htmlFor={id('estado')}>
        <span>Estado</span>
        <select id={id('estado')} value={v.estado} onChange={(e) => set('estado', e.target.value)}>
          {(tipo ? ESTADOS_POR_TIPO[tipo] : (['pendente'] as const)).map((e) => (
            <option key={e} value={e}>{tipo === 'orcamento' && e === 'pendente' ? 'Enviado' : NOME_ESTADO[e]}</option>
          ))}
        </select>
      </label>

      {despesa ? (
        <label className="campo largo" htmlFor={id('fornecedor')}>
          <span>Fornecedor</span>
          <input id={id('fornecedor')} value={v.fornecedor} onChange={(e) => set('fornecedor', e.target.value)} placeholder="Vercel, Supabase, PTisp…" />
        </label>
      ) : (
        <>
          <label className="campo" htmlFor={id('cliente')} style={{ gridColumn: 'span 2' }}>
            <span>Cliente</span>
            <select id={id('cliente')} value={v.cliente_id} onChange={(e) => set('cliente_id', e.target.value)} className={vazio(!v.cliente_id)}>
              <option value="">Escolher…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.nif ? ` · ${c.nif}` : ''}</option>)}
              <option value={NOVO_CLIENTE}>+ Novo cliente{v.cliente_nome ? `: ${v.cliente_nome}` : ''}</option>
            </select>
          </label>
          <label className="campo" htmlFor={id('projeto')} style={{ gridColumn: 'span 2' }}>
            <span>Projeto</span>
            <select id={id('projeto')} value={v.projeto_id} onChange={(e) => set('projeto_id', e.target.value)} disabled={!projetosCliente.length}>
              <option value="">{projetosCliente.length ? 'Nenhum' : v.cliente_id === NOVO_CLIENTE ? 'Cliente novo — cria o projeto depois' : 'Este cliente não tem projetos'}</option>
              {projetosCliente.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
          {v.cliente_id === NOVO_CLIENTE && (
            <>
              <label className="campo" htmlFor={id('cnome')} style={{ gridColumn: 'span 2' }}>
                <span>Nome do cliente</span>
                <input id={id('cnome')} value={v.cliente_nome} onChange={(e) => set('cliente_nome', e.target.value)} className={vazio(!v.cliente_nome.trim())} />
              </label>
              <label className="campo" htmlFor={id('cnif')}>
                <span>NIF</span>
                <input id={id('cnif')} value={v.cliente_nif} onChange={(e) => set('cliente_nif', e.target.value)} inputMode="numeric" />
              </label>
              <label className="campo" htmlFor={id('cmorada')} style={{ gridColumn: 'span 2' }}>
                <span>Morada</span>
                <input id={id('cmorada')} value={v.cliente_morada} onChange={(e) => set('cliente_morada', e.target.value)} />
              </label>
            </>
          )}
        </>
      )}

      <label className="campo largo" htmlFor={id('descricao')}>
        <span>Descrição</span>
        <input id={id('descricao')} value={v.descricao} onChange={(e) => set('descricao', e.target.value)} />
      </label>

      <label className="campo" htmlFor={id('base')}>
        <span>Valor base (sem IVA)</span>
        <input id={id('base')} className={`num ${vazio(base === null) ?? ''}`} inputMode="decimal" value={v.valor_base} onChange={(e) => set('valor_base', e.target.value, true)} />
      </label>
      <label className="campo" htmlFor={id('taxa')}>
        <span>Taxa IVA %</span>
        <input id={id('taxa')} className="num" inputMode="decimal" value={v.iva_taxa} onChange={(e) => set('iva_taxa', e.target.value, true)} />
      </label>
      <label className="campo" htmlFor={id('iva')}>
        <span>IVA</span>
        <input id={id('iva')} className="num" inputMode="decimal" value={v.iva} onChange={(e) => set('iva', e.target.value)} />
      </label>
      <label className="campo" htmlFor={id('total')}>
        <span>Total com IVA</span>
        <input id={id('total')} className="num" inputMode="decimal" value={v.total} onChange={(e) => set('total', e.target.value)} />
      </label>
      {!despesa && (
        <label className="campo" htmlFor={id('ret')}>
          <span>Retenção IRS</span>
          <input id={id('ret')} className="num" inputMode="decimal" value={v.retencao} onChange={(e) => set('retencao', e.target.value, true)} />
        </label>
      )}
      <label className="campo" htmlFor={id('receber')}>
        <span>{despesa ? 'Valor pago' : 'A receber na conta'}</span>
        <input id={id('receber')} className="num" inputMode="decimal" value={v.a_receber} onChange={(e) => set('a_receber', e.target.value)} />
        {lerNumero(v.a_receber) !== null && <small>{euro(lerNumero(v.a_receber))}</small>}
      </label>

      {naoBate && (
        <div className="alerta alerta-erro largo" role="alert">
          Base {euro(base)} + IVA {euro(iva)} = {euro(r2(base! + iva!))}, mas o total diz {euro(total)}.
        </div>
      )}
    </div>
  )
}
