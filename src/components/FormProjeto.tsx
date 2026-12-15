'use client'
import { useRef, useState, useTransition } from 'react'
import { apagarProjeto, guardarProjeto } from '@/app/acoes'
import { ESTADOS_PROJETO, NOME_ESTADO_PROJETO, type Cliente, type Projeto } from '@/lib/tipos'

export default function FormProjeto({ projeto, clientes }: { projeto?: Projeto; clientes: Cliente[] }) {
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [pendente, iniciar] = useTransition()
  const form = useRef<HTMLFormElement>(null)
  const p = projeto
  return (
    <form
      ref={form}
      className="pilha"
      action={(fd) =>
        iniciar(async () => {
          setErro(null); setOk(false)
          const r = await guardarProjeto(fd)
          if (r.erro) return setErro(r.erro)
          if (!p) form.current?.reset()
          setOk(true)
        })
      }
    >
      {p && <input type="hidden" name="id" value={p.id} />}
      {erro && <div className="alerta alerta-erro" role="alert">{erro}</div>}
      {ok && !erro && <div className="alerta alerta-ok" role="status">Guardado.</div>}
      <div className="grelha-form">
        <label className="campo" style={{ gridColumn: 'span 2' }}><span>Nome do projeto</span><input name="nome" defaultValue={p?.nome} required placeholder="Site e admin 73 Racing" /></label>
        <label className="campo" style={{ gridColumn: 'span 2' }}>
          <span>Cliente</span>
          <select name="cliente_id" defaultValue={p?.cliente_id ?? ''}>
            <option value="">Sem cliente</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="campo">
          <span>Estado</span>
          <select name="estado" defaultValue={p?.estado ?? 'em_curso'}>
            {ESTADOS_PROJETO.map((e) => <option key={e} value={e}>{NOME_ESTADO_PROJETO[e]}</option>)}
          </select>
        </label>
        <label className="campo"><span>Valor acordado (sem IVA)</span><input name="valor_acordado" className="num" inputMode="decimal" defaultValue={p?.valor_acordado ?? ''} /></label>
        <label className="campo"><span>Anuidade (sem IVA)</span><input name="anuidade" className="num" inputMode="decimal" defaultValue={p?.anuidade ?? ''} /></label>
        <label className="campo"><span>Início</span><input name="inicio" type="date" defaultValue={p?.inicio ?? ''} /></label>
        <label className="campo"><span>Próxima renovação</span><input name="proxima_renovacao" type="date" defaultValue={p?.proxima_renovacao ?? ''} /></label>
        <label className="campo largo"><span>Notas</span><textarea name="notas" rows={2} defaultValue={p?.notas ?? ''} /></label>
      </div>
      <div className="acoes" style={{ justifyContent: 'space-between' }}>
        {p ? (
          <button
            type="button"
            className="btn btn-perigo btn-pequeno"
            disabled={pendente}
            onClick={() => {
              if (!confirm(`Apagar o projeto "${p.nome}"? Os documentos ficam.`)) return
              iniciar(async () => {
                const r = await apagarProjeto(p.id)
                if (r.erro) setErro(r.erro)
              })
            }}
          >
            Apagar
          </button>
        ) : <span />}
        <button className="btn btn-escuro" disabled={pendente}>{pendente ? 'A guardar…' : p ? 'Guardar projeto' : 'Criar projeto'}</button>
      </div>
    </form>
  )
}
