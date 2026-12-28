import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PRIVADAS = /^\/(painel|orcamentos|clientes|precos|assinatura|conta|avisos|admin)(\/|$)/

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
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

  // Só um atalho de navegação. Quem protege os dados são as páginas e o banco.
  if (!data?.claims && PRIVADAS.test(request.nextUrl.pathname)) {
    const url = new URL('/login', request.url)
    url.searchParams.set('voltar', request.nextUrl.pathname)
    const ida = NextResponse.redirect(url)
    for (const c of response.cookies.getAll()) ida.cookies.set(c)
    return ida
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/|api/|p/|icon.svg|.*\\.(?:png|jpg|svg|ico|txt|xml)$).*)'],
}
