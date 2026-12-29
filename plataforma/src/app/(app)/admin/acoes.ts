'use server'
import { revalidatePath } from 'next/cache'
import { exigirAdmin } from '@/lib/sessao'
import type { Estado } from '@/lib/validacao'

export async function definirStatus(form: FormData) {
  const { supabase } = await exigirAdmin()
  const { error } = await supabase.rpc('admin_definir_status', { p_user: form.get('id'), p_status: form.get('status') === 'bloqueado' ? 'bloqueado' : 'ativo' })
  if (error) throw new Error('Não foi possível alterar')
  revalidatePath('/admin')
}

export async function liberarDias(_: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await exigirAdmin()
  const { error } = await supabase.rpc('admin_liberar_dias', { p_user: form.get('id'), p_dias: Number(form.get('dias')) || 0 })
  if (error) return { erro: 'Informe de 1 a 366 dias.' }
  revalidatePath('/admin')
  return { ok: 'Dias liberados.' }
}
