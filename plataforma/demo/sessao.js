import { redirect } from './nav.js'
import { supabaseUsuario } from './servicos.js'
import { sessao } from './banco.js'
export async function exigirLogin() {
  const supabase = await supabaseUsuario()
  const { data: eu } = sessao.id ? await supabase.rpc('minha_situacao') : {}
  if (!eu) redirect('/login')
  return { supabase, id: sessao.id, eu }
}
export async function exigirAcesso() { const s = await exigirLogin(); if (!s.eu.acesso) redirect('/minha-assinatura'); return s }
export async function exigirAdmin() { const s = await exigirLogin(); if (!s.eu.admin) redirect('/proibido'); return s }
