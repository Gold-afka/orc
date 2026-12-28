import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

/** Cliente com a sessão de quem está usando. Tudo passa pelas políticas de acesso do banco. */
export async function supabaseUsuario() {
  const jar = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(lista) {
          try {
            for (const { name, value, options } of lista) jar.set(name, value, options)
          } catch {
            // Server Components não gravam cookies; o proxy.ts já renova a sessão.
          }
        },
      },
    },
  )
}

/** Cliente com a chave secreta, que ignora as políticas de acesso. Usar só no servidor e com cuidado. */
export function supabaseServico() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
