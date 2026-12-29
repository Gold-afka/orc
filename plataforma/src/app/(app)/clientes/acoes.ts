'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { exigirAcesso } from '@/lib/sessao'
import { cliente, digitado, erroZod, type Estado } from '@/lib/validacao'

export async function salvarCliente(_: Estado, form: FormData): Promise<Estado> {
  const r = cliente.safeParse(Object.fromEntries(form))
  if (!r.success) return { erro: erroZod(r.error), campos: digitado(form) }
  const { supabase } = await exigirAcesso()
  const d = { nome: r.data.nome, telefone: r.data.telefone || null, email: r.data.email || null, endereco: r.data.endereco || null }
  const id = String(form.get('id') ?? '')
  const { error } = id ? await supabase.from('clients').update(d).eq('id', id) : await supabase.from('clients').insert(d)
  if (error) return { erro: 'Não foi possível salvar o cliente.', campos: digitado(form) }
  revalidatePath('/clientes')
  redirect('/clientes')
}

export async function excluirCliente(form: FormData) {
  const { supabase } = await exigirAcesso()
  const { error } = await supabase.from('clients').delete().eq('id', String(form.get('id')))
  if (error) throw new Error('Não foi possível excluir')
  revalidatePath('/clientes')
  redirect('/clientes')
}
