'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { lerNumero } from '@/lib/formato'
import { exigirAcesso } from '@/lib/sessao'
import { digitado, erroZod, preco, type Estado } from '@/lib/validacao'

export async function salvarPreco(_: Estado, form: FormData): Promise<Estado> {
  const campos = digitado(form)
  const r = preco.safeParse({ ...Object.fromEntries(form), preco: lerNumero(String(form.get('preco') ?? '')) })
  if (!r.success) return { erro: erroZod(r.error), campos }
  const { supabase, eu } = await exigirAcesso()
  const d = { ...r.data, ...(eu.admin && { global: form.get('global') === 'on' }) }
  const id = String(form.get('id') ?? '')
  const { error } = id ? await supabase.from('price_table').update(d).eq('id', id) : await supabase.from('price_table').insert(d)
  if (error) return { erro: 'Não foi possível salvar o preço.', campos }
  revalidatePath('/precos')
  redirect('/precos')
}

export async function excluirPreco(form: FormData) {
  const { supabase } = await exigirAcesso()
  const { error } = await supabase.from('price_table').delete().eq('id', String(form.get('id')))
  if (error) throw new Error('Não foi possível excluir')
  revalidatePath('/precos')
  redirect('/precos')
}
