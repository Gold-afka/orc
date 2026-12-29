'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { exigirAcesso } from '@/lib/sessao'
import { orcamento, termo, erroZod, type Estado } from '@/lib/validacao'

const FALHOU = 'Não foi possível salvar. Confira sua conexão e tente de novo.'

export async function salvarOrcamento(id: string | null, dados: unknown, guardarCliente: boolean): Promise<{ erro: string } | { id: string; client_id: string | null }> {
  const r = orcamento.safeParse(dados)
  if (!r.success) return { erro: erroZod(r.error) }
  const { supabase } = await exigirAcesso()
  const d = r.data
  if (guardarCliente && !d.client_id && d.cliente) {
    const { data, error } = await supabase.from('clients')
      .insert({ nome: d.cliente, telefone: d.telefone || null, endereco: d.endereco || null }).select('id').single()
    if (error) return { erro: FALHOU }
    d.client_id = data.id
  }
  const { data, error } = await supabase.rpc('salvar_orcamento', { p_id: id, p_dados: {
    titulo: d.titulo, client_id: d.client_id, cliente_nome: d.cliente, cliente_telefone: d.telefone, endereco: d.endereco,
    data_emissao: d.data, observacoes: d.observacoes, status: d.status, bdi_percentual: d.bdi, imposto_percentual: d.imposto, itens: d.itens,
  } })
  if (error) { console.error('salvar_orcamento', error.code, error.message); return { erro: FALHOU } }
  revalidatePath('/', 'layout')
  return { id: data as string, client_id: d.client_id }
}

export async function buscarPrecos(q: string) {
  const { supabase } = await exigirAcesso()
  const { data } = await supabase.from('price_table').select('id, descricao, unidade, preco, global')
    .ilike('descricao', `%${termo(q)}%`).order('descricao').limit(30)
  return (data ?? []) as { id: string; descricao: string; unidade: string; preco: number; global: boolean }[]
}

export async function duplicar(form: FormData) {
  const { supabase } = await exigirAcesso()
  const { data, error } = await supabase.rpc('duplicar_orcamento', { p_id: form.get('id') })
  if (error) throw new Error('Não foi possível duplicar')
  revalidatePath('/', 'layout')
  redirect(`/orcamentos/${data}`)
}

export async function excluir(form: FormData) {
  const { supabase } = await exigirAcesso()
  const { error } = await supabase.from('budgets').delete().eq('id', String(form.get('id')))
  if (error) throw new Error('Não foi possível excluir')
  revalidatePath('/', 'layout')
  redirect('/orcamentos')
}

export async function compartilhar(_: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await exigirAcesso()
  const { error } = await supabase.rpc('compartilhar_orcamento', { p_id: form.get('id'), p_ativo: form.get('ativo') === '1' })
  if (error) return { erro: 'Não foi possível atualizar o link.' }
  revalidatePath('/', 'layout')
}
