'use server'
import { redirect } from 'next/navigation'
import { supabaseUsuario } from '@/lib/supabase/server'
import { SITE } from '@/lib/site'
import { cadastro, caminhoInterno, digitado, email, erroZod, senha, type Estado } from '@/lib/validacao'

const ESPERE = 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'

export async function cadastrar(_: Estado, form: FormData): Promise<Estado> {
  const campos = digitado(form)
  const r = cadastro.safeParse(Object.fromEntries(form))
  if (!r.success) return { erro: erroZod(r.error), campos }
  const { nome, telefone, tipo } = r.data
  const supabase = await supabaseUsuario()
  const { data, error } = await supabase.auth.signUp({
    email: r.data.email, password: r.data.senha,
    options: { data: { nome, telefone, tipo, aceite_termos: 'true' }, emailRedirectTo: `${SITE}/auth/confirm` },
  })
  // E-mail já cadastrado segue para a mesma tela, para não revelar quem tem conta.
  if (error && error.code !== 'user_already_exists') {
    if (error.code === 'weak_password') return { erro: 'Escolha uma senha mais forte.', campos }
    if (error.status === 429) return { erro: ESPERE, campos }
    console.error('cadastro', error.code, error.message)
    return { erro: 'Não foi possível criar a conta agora. Tente de novo em instantes.', campos }
  }
  redirect(data.session ? '/painel' : '/confirme-email')
}

export async function entrar(_: Estado, form: FormData): Promise<Estado> {
  const campos = digitado(form)
  const e = email.safeParse(form.get('email'))
  if (!e.success) return { erro: 'E-mail inválido', campos }
  const supabase = await supabaseUsuario()
  const { error } = await supabase.auth.signInWithPassword({ email: e.data, password: String(form.get('senha') ?? '') })
  if (error) {
    if (error.code === 'email_not_confirmed') {
      await supabase.auth.resend({ type: 'signup', email: e.data, options: { emailRedirectTo: `${SITE}/auth/confirm` } })
      return { erro: 'Falta confirmar seu e-mail. Enviamos o link de novo, confira também o spam.', campos }
    }
    return { erro: error.status === 429 ? ESPERE : 'E-mail ou senha incorretos.', campos }
  }
  redirect(caminhoInterno(form.get('voltar')))
}

export async function recuperar(_: Estado, form: FormData): Promise<Estado> {
  const e = email.safeParse(form.get('email'))
  if (!e.success) return { erro: 'E-mail inválido', campos: digitado(form) }
  const supabase = await supabaseUsuario()
  const { error } = await supabase.auth.resetPasswordForEmail(e.data, { redirectTo: `${SITE}/auth/confirm?next=/nova-senha` })
  if (error?.status === 429) return { erro: ESPERE }
  if (error) console.error('recuperar', error.code, error.message)
  return { ok: 'Se este e-mail tiver uma conta, o link para criar uma nova senha chega em alguns minutos.' }
}

export async function trocarSenha(_: Estado, form: FormData): Promise<Estado> {
  const s = senha.safeParse(form.get('senha'))
  if (!s.success) return { erro: erroZod(s.error) }
  if (s.data !== form.get('senha2')) return { erro: 'As duas senhas estão diferentes.' }
  const supabase = await supabaseUsuario()
  const { error } = await supabase.auth.updateUser({ password: s.data })
  if (error) {
    if (error.code === 'same_password') return { erro: 'Escolha uma senha diferente da atual.' }
    if (error.code === 'weak_password') return { erro: 'Escolha uma senha mais forte.' }
    if (error.code === 'reauthentication_needed') return { erro: 'Por segurança, use "Esqueci minha senha" na tela de login.' }
    return { erro: 'O link expirou. Peça um novo em "Esqueci minha senha".' }
  }
  redirect('/painel')
}

export async function sair() {
  const supabase = await supabaseUsuario()
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/login')
}
