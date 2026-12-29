import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { supabaseUsuario } from './supabase/server'

export type Situacao = {
  nome: string
  email: string
  admin: boolean
  acesso: boolean
  situacao: 'trial' | 'active' | 'overdue' | 'canceled' | 'expired' | 'suspended'
  plano: string | null
  inicio: string | null
  vencimento: string | null
  dias: number | null
  orcamentos: number
  avisos: number
}

/** Usuário autenticado e a situação dele, calculada no banco. */
export const exigirLogin = cache(async () => {
  const supabase = await supabaseUsuario()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect('/login')
  const { data: eu, error } = await supabase.rpc('minha_situacao')
  if (error) throw new Error('Não foi possível carregar sua conta', { cause: error })
  if (!eu) redirect('/login')
  return { supabase, id: data.claims.sub, eu: eu as Situacao }
})

/** Exige teste ou assinatura em dia. Quem está vencido vai para a tela de assinatura. */
export async function exigirAcesso() {
  const s = await exigirLogin()
  if (!s.eu.acesso) redirect('/minha-assinatura')
  return s
}

export async function exigirAdmin() {
  const s = await exigirLogin()
  if (!s.eu.admin) redirect('/painel') // quem não é admin já recebeu 403 no proxy.ts
  return s
}
