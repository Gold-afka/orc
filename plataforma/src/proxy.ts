import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PRIVADAS = /^\/(painel|construorca|construorca-app|orcamentos|clientes|precos|treinamento|minha-assinatura|conta|avisos|admin)(\/|$)/

export async function proxy(request: NextRequest) {
  const caminho = request.nextUrl.pathname
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(lista, headers) {
          for (const { name, value } of lista) request.cookies.set(name, value)
          response = NextResponse.next({ request })
          for (const { name, value, options } of lista) response.cookies.set(name, value, options)
          for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v)
        },
      },
    },
  )
  const { data } = await supabase.auth.getClaims()
  const comCookies = (r: NextResponse) => { for (const c of response.cookies.getAll()) r.cookies.set(c); return r }

  // Só atalhos de navegação. Quem protege os dados são as páginas e o banco.
  if (!data?.claims && PRIVADAS.test(caminho)) {
    const url = new URL('/login', request.url)
    if (!caminho.startsWith('/construorca-app')) url.searchParams.set('voltar', caminho)
    return comCookies(NextResponse.redirect(url))
  }
  if (/^\/(admin|construorca-app)(\/|$)/.test(caminho)) {
    const { data: eu } = await supabase.rpc('minha_situacao')
    if (caminho.startsWith('/admin') && !eu?.admin) return comCookies(NextResponse.rewrite(new URL('/proibido', request.url), { status: 403 }))
    if (caminho.startsWith('/construorca-app') && !eu?.acesso) return comCookies(NextResponse.redirect(new URL('/minha-assinatura', request.url)))
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/|api/|p/|.*\\.(?:png|jpg|svg|ico|txt|xml|js|webmanifest)$).*)'],
}
