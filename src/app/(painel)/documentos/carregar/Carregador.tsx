'use client'

/* Arrastas um ou vários ficheiros → cada um vai para o storage (pasta
   pendentes/), é lido no servidor e aparece num cartão para reveres.
   Só fica na base de dados quando carregas em Guardar. */

import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/cliente'
import { descartarFicheiro, guardarDocumento } from '@/app/acoes'
import FormDocumento, { faltas, type Valores } from '@/components/FormDocumento'
import { paraInput, valoresDeExtracao } from '@/components/valores'
import type { Cliente, Projeto, ResultadoExtracao } from '@/lib/tipos'

type Fase = 'a-enviar' | 'a-ler' | 'rever' | 'a-guardar' | 'guardado' | 'erro'

interface Item {
  chave: string
  nome: string
  mime: string
  fase: Fase
  erro?: string
  path?: string
  hash?: string
  resultado?: ResultadoExtracao
  valores?: Valores
  docId?: string
}

const ACEITES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']
const MAX = 15 * 1024 * 1024

async function sha256(f: File) {
  const buf = await crypto.subtle.digest('SHA-256', await f.arrayBuffer())
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function nomeSeguro(n: string) {
  return n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').slice(-80)
}

export default function Carregador({ clientes, projetos }: { clientes: Cliente[]; projetos: Projeto[] }) {
  const [itens, setItens] = useState<Item[]>([])
  const [arrastar, setArrastar] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const atualizar = useCallback((chave: string, patch: Partial<Item>) => {
    setItens((l) => l.map((i) => (i.chave === chave ? { ...i, ...patch } : i)))
  }, [])

  async function processar(f: File, chave: string) {
    try {
      const mime = f.type || (f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : '')
      if (!ACEITES.includes(mime)) throw new Error(`Formato não suportado (${mime || 'desconhecido'}). Usa PDF, JPG, PNG ou WebP.`)
      if (f.size > MAX) throw new Error('Ficheiro maior que 15 MB.')
      const hash = await sha256(f)
      const path = `pendentes/${Date.now()}-${nomeSeguro(f.name)}`
      const supabase = supabaseBrowser()
      const { error } = await supabase.storage.from('documentos').upload(path, f, { contentType: mime, upsert: false })
      if (error) throw new Error(`Falhou o envio para o storage: ${error.message}`)
      atualizar(chave, { fase: 'a-ler', path, hash, mime })

      const res = await fetch('/api/extrair', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path, mime, hash }),
      })
      const json = await res.json().catch(() => ({ erro: `Resposta inválida do servidor (${res.status}).` }))
      if (!res.ok || json.erro) throw new Error(json.erro ?? `Erro ${res.status} a ler o ficheiro.`)
      const resultado = json as ResultadoExtracao
      atualizar(chave, { fase: 'rever', resultado, valores: valoresDeExtracao(resultado) })
    } catch (e) {
      atualizar(chave, { fase: 'erro', erro: (e as Error).message })
    }
  }

  async function adicionar(files: FileList | File[]) {
    const novos: Item[] = [...files].map((f, i) => ({ chave: `${Date.now()}-${i}-${f.name}`, nome: f.name, mime: f.type, fase: 'a-enviar' }))
    setItens((l) => [...novos, ...l])
    const lista = [...files]
    // dois de cada vez, para não afogar a ligação no iPad
    let k = 0
    const trabalhador = async () => {
      while (k < lista.length) {
        const i = k++
        await processar(lista[i], novos[i].chave)
      }
    }
    await Promise.all([trabalhador(), trabalhador()])
  }

  async function guardar(item: Item) {
    if (!item.valores) return
    const falta = faltas(item.valores)
    if (falta.length) {
      atualizar(item.chave, { erro: `Falta preencher: ${falta.join(', ')}.` })
      return
    }
    atualizar(item.chave, { fase: 'a-guardar', erro: undefined })
    const r = await guardarDocumento(
      paraInput(item.valores, {
        ficheiro_path: item.path,
        ficheiro_nome: item.nome,
        ficheiro_hash: item.hash,
        extracao: item.resultado ? { metodo: item.resultado.metodo, campos: item.resultado.campos, avisos: item.resultado.avisos } : null,
      }),
    )
    if (r.erro) atualizar(item.chave, { fase: 'rever', erro: r.erro })
    else atualizar(item.chave, { fase: 'guardado', docId: r.id })
  }

  async function descartar(item: Item) {
    if (item.path) {
      const r = await descartarFicheiro(item.path)
      if (r.erro) {
        atualizar(item.chave, { erro: `Não consegui apagar o ficheiro do storage: ${r.erro}` })
        return
      }
    }
    setItens((l) => l.filter((i) => i.chave !== item.chave))
  }

  const prontos = itens.filter((i) => i.fase === 'rever' && !i.resultado?.duplicado)

  return (
    <div className="pilha">
      <label
        className={`zona${arrastar ? ' ativa' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setArrastar(true) }}
        onDragLeave={() => setArrastar(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastar(false)
          if (e.dataTransfer.files.length) adicionar(e.dataTransfer.files)
        }}
      >
        <input
          ref={input}
          type="file"
          multiple
          accept=".pdf,image/*"
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
          onChange={(e) => {
            if (e.target.files?.length) adicionar(e.target.files)
            e.target.value = ''
          }}
        />
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M4 15v3a3 3 0 003 3h10a3 3 0 003-3v-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <strong>Larga aqui notas de pagamento, faturas, orçamentos ou despesas</strong>
        <span>PDF ou fotografia · vários de uma vez · até 15 MB cada</span>
      </label>

      {prontos.length > 1 && (
        <div className="acoes" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-principal" onClick={async () => { for (const i of prontos) await guardar(i) }}>
            Guardar os {prontos.length} documentos
          </button>
        </div>
      )}

      {itens.map((item) => (
        <article key={item.chave} className="cartao-rev" aria-busy={item.fase === 'a-enviar' || item.fase === 'a-ler' || item.fase === 'a-guardar'}>
          <header>
            <div>
              <div className="t">{item.nome}</div>
              <div className="sub">
                {item.fase === 'a-enviar' && 'A enviar…'}
                {item.fase === 'a-ler' && 'A ler o documento…'}
                {item.fase === 'rever' && (item.resultado?.metodo === 'ia' ? 'Lido com IA — confirma os valores' : item.resultado?.metodo === 'texto' ? 'Lido automaticamente — confirma os valores' : 'Não consegui ler — preenche à mão')}
                {item.fase === 'a-guardar' && 'A guardar…'}
                {item.fase === 'guardado' && <span className="estado estado-pago">Guardado</span>}
                {item.fase === 'erro' && <span className="estado estado-atraso">Erro</span>}
              </div>
            </div>
            <div className="acoes">
              {item.fase === 'guardado' && item.docId && <Link className="btn btn-pequeno" href={`/documentos/${item.docId}`}>Abrir</Link>}
              {(item.fase === 'rever' || item.fase === 'erro') && (
                <button className="btn btn-pequeno btn-texto" onClick={() => descartar(item)}>Descartar</button>
              )}
              {item.fase === 'rever' && !item.resultado?.duplicado && (
                <button className="btn btn-principal" onClick={() => guardar(item)}>Guardar</button>
              )}
            </div>
          </header>

          {item.erro && <div className="alerta alerta-erro" role="alert">{item.erro}</div>}

          {item.resultado?.duplicado && (
            <div className="alerta alerta-erro" role="alert">
              Este ficheiro já está carregado{item.resultado.duplicado.numero ? ` (${item.resultado.duplicado.numero})` : ''}.{' '}
              <Link href={`/documentos/${item.resultado.duplicado.id}`}>Ver o documento</Link> ou descarta este.
            </div>
          )}

          {item.fase === 'rever' && item.resultado && item.resultado.avisos.length > 0 && (
            <div className="alerta alerta-aviso">
              <ul>{item.resultado.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
            </div>
          )}

          {(item.fase === 'rever' || item.fase === 'a-guardar') && item.valores && !item.resultado?.duplicado && (
            <FormDocumento
              idPrefixo={item.chave}
              valores={item.valores}
              onChange={(v) => atualizar(item.chave, { valores: v, erro: undefined })}
              clientes={clientes}
              projetos={projetos}
            />
          )}
        </article>
      ))}
    </div>
  )
}
