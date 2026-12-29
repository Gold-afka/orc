import type { NextRequest } from 'next/server'
import { csv } from '@/lib/csv'
import { data, hoje, SITUACOES, TIPOS } from '@/lib/formato'
import { exigirAdmin } from '@/lib/sessao'
import { supabaseServico } from '@/lib/supabase/server'

const PASSO = 1000 // máximo de linhas que o Supabase devolve por vez
async function todas(buscar: (de: number, ate: number) => PromiseLike<{ data: any[] | null; error: unknown }>) {
  const r: any[] = []
  for (let de = 0; ; de += PASSO) {
    const { data, error } = await buscar(de, de + PASSO - 1)
    if (error) throw error
    r.push(...data!)
    if (data!.length < PASSO) return r
  }
}

export async function GET(request: NextRequest) {
  const { supabase } = await exigirAdmin()
  const pagamentos = request.nextUrl.searchParams.get('tipo') === 'pagamentos'
  const texto = pagamentos
    ? csv([['Pago em', 'Vencimento', 'Usuário', 'E-mail', 'Valor', 'Forma', 'Situação', 'Código Asaas'],
        ...(await todas((a, b) => supabaseServico().from('payments').select('*, profiles(nome, email)').order('vencimento', { ascending: false }).order('id').range(a, b)))
          .map((p) => [data(p.data_pagamento), data(p.vencimento), p.profiles?.nome, p.profiles?.email, Number(p.valor), p.metodo, p.status, p.asaas_payment_id])])
    : csv([['Nome', 'E-mail', 'WhatsApp', 'Tipo', 'Desde', 'Situação', 'Plano', 'Vencimento', 'Orçamentos', 'Total pago'],
        ...(await todas((a, b) => supabase.rpc('admin_usuarios').range(a, b)))
          .map((u) => [u.nome, u.email, u.telefone, TIPOS[u.tipo], data(u.criado_em), SITUACOES[u.situacao].nome, u.plano, data(u.vencimento), Number(u.orcamentos), Number(u.pago)])])
  return new Response(texto, { headers: {
    'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'private, no-store',
    'Content-Disposition': `attachment; filename="construorca-${pagamentos ? 'pagamentos' : 'usuarios'}-${hoje()}.csv"`,
  } })
}
