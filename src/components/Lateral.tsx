'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { sair } from '@/app/acoes'
import {
  IcoCarregar, IcoClientes, IcoDespesas, IcoDocumentos, IcoOrcamentos, IcoPainel, IcoProjetos, IcoReceber, IcoRecolher, IcoSair,
} from './Icones'

export interface Contagens {
  pendentes: number
  atrasados: number
  orcamentos: number
  renovacoes: number
}

type Item = {
  href: string
  nome: string
  Icone: (p: { className?: string }) => JSX.Element
  ativo: (path: string, q: URLSearchParams) => boolean
  contador?: number
  alerta?: boolean
}

const CHAVE = 'webwhat-menu-recolhido'

export default function Lateral({ contagens }: { contagens: Contagens }) {
  const path = usePathname()
  const q = useSearchParams()
  const [recolhido, setRecolhido] = useState(false)

  useEffect(() => {
    try {
      setRecolhido(localStorage.getItem(CHAVE) === '1')
    } catch {
      /* sem storage: fica aberto */
    }
  }, [])

  const alternar = () => {
    const novo = !recolhido
    setRecolhido(novo)
    try {
      localStorage.setItem(CHAVE, novo ? '1' : '0')
    } catch {
      /* ignora */
    }
  }

  const emDocs = (p: string) => p === '/documentos'
  const grupos: Array<{ titulo: string; itens: Item[] }> = [
    {
      titulo: 'Geral',
      itens: [
        { href: '/', nome: 'Visão geral', Icone: IcoPainel, ativo: (p) => p === '/' },
        { href: '/documentos/carregar', nome: 'Carregar', Icone: IcoCarregar, ativo: (p) => p.startsWith('/documentos/carregar') },
      ],
    },
    {
      titulo: 'Dinheiro',
      itens: [
        {
          href: '/documentos', nome: 'Documentos', Icone: IcoDocumentos,
          ativo: (p, s) => (emDocs(p) && !s.get('tipo') && !s.get('estado')) || (/^\/documentos\/(?!carregar)/.test(p)),
        },
        {
          href: '/documentos?estado=pendente', nome: 'A receber', Icone: IcoReceber,
          ativo: (p, s) => emDocs(p) && (s.get('estado') === 'pendente' || s.get('estado') === 'atraso') && !s.get('tipo'),
          contador: contagens.pendentes, alerta: contagens.atrasados > 0,
        },
        {
          href: '/documentos?tipo=orcamento', nome: 'Orçamentos', Icone: IcoOrcamentos,
          ativo: (p, s) => emDocs(p) && s.get('tipo') === 'orcamento', contador: contagens.orcamentos,
        },
        {
          href: '/documentos?tipo=despesa', nome: 'Despesas', Icone: IcoDespesas,
          ativo: (p, s) => emDocs(p) && s.get('tipo') === 'despesa',
        },
      ],
    },
    {
      titulo: 'Negócio',
      itens: [
        { href: '/projetos', nome: 'Projetos', Icone: IcoProjetos, ativo: (p) => p.startsWith('/projetos'), contador: contagens.renovacoes },
        { href: '/clientes', nome: 'Clientes', Icone: IcoClientes, ativo: (p) => p.startsWith('/clientes') },
      ],
    },
  ]

  return (
    <aside className="lateral" data-recolhido={recolhido ? 'true' : 'false'}>
      <Link href="/" className="marca" aria-label="webwhat? — visão geral">
        {/* eslint-disable @next/next/no-img-element */}
        <img className="wordmark" src="/wordmark.webp" alt="webwhat?" width={480} height={89} />
        <img className="avatar" src="/avatar.webp" alt="" width={128} height={128} />
        {/* eslint-enable @next/next/no-img-element */}
      </Link>

      <nav className="grupos" aria-label="Principal">
        {grupos.map((g) => (
          <div className="grupo" key={g.titulo}>
            <h2>{g.titulo}</h2>
            {g.itens.map(({ href, nome, Icone, ativo, contador, alerta }) => {
              const atual = ativo(path, q)
              const titulo = contador ? `${nome} (${contador})` : nome
              return (
                <Link key={href} href={href} className="item" data-nome={titulo} aria-label={titulo} aria-current={atual ? 'page' : undefined}>
                  <Icone />
                  <span className="nome">{nome}</span>
                  {contador ? <span className={`contador${alerta ? ' alerta-c' : ''}`}>{contador}</span> : null}
                  {contador ? <span className={`ponto${alerta ? ' alerta-c' : ''}`} aria-hidden="true" /> : null}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="fundo">
        <button type="button" className="item recolher" onClick={alternar} data-nome={recolhido ? 'Abrir menu' : 'Recolher menu'} aria-label={recolhido ? 'Abrir menu' : 'Recolher menu'}>
          <IcoRecolher />
          <span className="nome">Recolher menu</span>
        </button>
        <form action={sair}>
          <button type="submit" className="item" data-nome="Sair" aria-label="Sair">
            <IcoSair />
            <span className="nome">Sair</span>
          </button>
        </form>
      </div>
    </aside>
  )
}
