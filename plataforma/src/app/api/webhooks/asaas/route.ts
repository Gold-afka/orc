import { after } from 'next/server'
import { cancelarAssinatura } from '@/lib/asaas'
import { enviarAvisosPendentes } from '@/lib/avisos'
import { confere } from '@/lib/segredo'
import { supabaseServico } from '@/lib/supabase/server'

/** O Asaas só aceita 200. Qualquer outra resposta faz ele tentar de novo, e a repetição é segura. */
export async function POST(request: Request) {
  if (!confere(request.headers.get('asaas-access-token'), process.env.ASAAS_WEBHOOK_TOKEN)) return new Response('Não autorizado', { status: 401 })
  const evento = await request.json().catch(() => null)
  if (typeof evento?.id !== 'string' || typeof evento?.event !== 'string') return new Response('Evento inválido', { status: 400 })
  const { data, error } = await supabaseServico().rpc('processar_evento_asaas', { p: evento })
  if (error) {
    console.error('webhook asaas', evento.id, evento.event, error.message)
    return new Response('Erro ao processar', { status: 500 })
  }
  if (data === 'pago' || data === 'vencido') after(() => enviarAvisosPendentes().catch((e) => console.error('avisos', e)))
  // Dinheiro devolvido: para também as próximas cobranças.
  const recorrencia = evento.payment?.subscription
  if (data === 'estornado' && typeof recorrencia === 'string') after(() => cancelarAssinatura(recorrencia).catch((e) => console.error('cancelar após estorno', e)))
  return Response.json({ resultado: data })
}
