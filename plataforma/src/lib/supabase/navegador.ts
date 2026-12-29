import { createBrowserClient } from '@supabase/ssr'

/** Cliente do navegador, com a sessão de quem está usando. */
export const supabaseNavegador = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
