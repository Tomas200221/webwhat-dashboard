'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { sair } from '@/app/acoes'

const LINKS = [
  { href: '/', nome: 'Painel' },
  { href: '/documentos', nome: 'Documentos' },
  { href: '/documentos/carregar', nome: 'Carregar' },
  { href: '/projetos', nome: 'Projetos' },
  { href: '/clientes', nome: 'Clientes' },
]

export default function Lateral() {
  const path = usePathname()
  const ativo = (href: string) =>
    href === '/' ? path === '/' : href === '/documentos' ? path.startsWith('/documentos') && !path.startsWith('/documentos/carregar') : path.startsWith(href)
  return (
    <aside className="lateral">
      <Link href="/" className="marca" aria-label="webwhat? — painel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/wordmark.webp" alt="webwhat?" width={480} height={89} />
      </Link>
      <nav aria-label="Principal">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={ativo(l.href) ? 'page' : undefined}>
            {l.nome}
          </Link>
        ))}
      </nav>
      <form action={sair} className="sair">
        <button type="submit">Sair</button>
      </form>
    </aside>
  )
}
