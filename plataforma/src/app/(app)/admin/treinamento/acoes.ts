'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { exigirAdmin } from '@/lib/sessao'
import { lerYoutube } from '@/lib/treinamento'
import { digitado, erroZod, video, type Estado } from '@/lib/validacao'

export async function salvarVideo(_: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await exigirAdmin()
  const campos = digitado(form)
  const r = video.safeParse(Object.fromEntries(form))
  if (!r.success) return { erro: erroZod(r.error), campos }
  const youtube_id = lerYoutube(String(form.get('link') ?? ''))
  if (!youtube_id) return { erro: 'Não reconheci esse link. Copie o link do vídeo no YouTube e cole aqui.', campos }
  const d = { ...r.data, youtube_id }
  const id = String(form.get('id') ?? '')
  const { error } = id ? await supabase.from('training_videos').update(d).eq('id', id) : await supabase.from('training_videos').insert(d)
  if (error) return { erro: error.code === '23505' ? 'Esse vídeo já está no treinamento.' : 'Não foi possível salvar o vídeo.', campos }
  revalidatePath('/admin/treinamento')
  redirect('/admin/treinamento')
}

export async function moverVideo(form: FormData) {
  const { supabase } = await exigirAdmin()
  const { error } = await supabase.rpc('mover_video', { p_id: String(form.get('id')), p_subir: form.get('para') === 'cima' })
  if (error) throw new Error('Não foi possível mudar a ordem')
  revalidatePath('/admin/treinamento')
}

export async function excluirVideo(form: FormData) {
  const { supabase } = await exigirAdmin()
  const { error } = await supabase.from('training_videos').delete().eq('id', String(form.get('id')))
  if (error) throw new Error('Não foi possível excluir')
  revalidatePath('/admin/treinamento')
}
