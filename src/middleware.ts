import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

/* Renova a sessão em cada pedido e manda para /login quem não entrou. */
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !chave) {
    return new NextResponse('Configuração em falta: NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY', { status: 500 })
  }

  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (lista: { name: string; value: string; options: CookieOptions }[]) => {
        lista.forEach(({ name, value }) => req.cookies.set(name, value))
        res = NextResponse.next({ request: req })
        lista.forEach(({ name, value, options }) => res.cookies.set(name, value, options))
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()
  const emLogin = req.nextUrl.pathname.startsWith('/login')
  const dono = process.env.DONO_EMAIL?.trim().toLowerCase()
  const autorizado = !!user && (!dono || user.email?.toLowerCase() === dono)

  if (!autorizado && !emLogin) {
    const destino = req.nextUrl.clone()
    destino.pathname = '/login'
    destino.search = user ? '?erro=sem-acesso' : ''
    return NextResponse.redirect(destino)
  }
  if (autorizado && emLogin) {
    const destino = req.nextUrl.clone()
    destino.pathname = '/'
    destino.search = ''
    return NextResponse.redirect(destino)
  }
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|icon.png|apple-touch-icon.png|wordmark.webp|avatar.webp|favicon.ico).*)'],
}
