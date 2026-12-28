import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import type { Proposta } from '@/lib/pdf'

export async function listarClientes(supabase: SupabaseClient) {
  const { data, error } = await supabase.from('clients').select('id, nome, telefone, endereco').order('nome').limit(1000)
  if (error) throw error
  return data as { id: string; nome: string; telefone: string | null; endereco: string | null }[]
}

const CAMPOS = '*, budget_items(descricao, unidade, quantidade, valor_unitario, total), autor:users(nome, empresa, registro, telefone, email)'

async function ler(supabase: SupabaseClient, coluna: 'id' | 'link_token', valor: string) {
  if (!z.uuid().safeParse(valor).success) notFound()
  const { data, error } = await supabase.from('budgets').select(CAMPOS).eq(coluna, valor)
    .order('ordem', { referencedTable: 'budget_items' }).maybeSingle()
  if (error) throw error
  if (!data) notFound()
  const { budget_items, ...o } = data as Record<string, unknown>
  return { ...o, itens: budget_items } as Proposta
}
export const lerOrcamento = (s: SupabaseClient, id: string) => ler(s, 'id', id)
export const lerPorLink = (s: SupabaseClient, token: string) => ler(s, 'link_token', token)
