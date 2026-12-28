import { enviarAvisosPendentes } from '@/lib/avisos'
import { confere } from '@/lib/segredo'
import { supabaseServico } from '@/lib/supabase/server'

/** Rotina diária, chamada pela Vercel às 8h de Brasília (ver vercel.json). */
export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET
  if (!confere(request.headers.get('authorization'), segredo && `Bearer ${segredo}`)) return new Response('Não autorizado', { status: 401 })
  const { error } = await supabaseServico().rpc('gerar_avisos')
  if (error) { console.error('gerar_avisos', error.message); return new Response('Erro', { status: 500 }) }
  try {
    return Response.json({ emails: await enviarAvisosPendentes() })
  } catch (e) {
    console.error('avisos', e)
    return new Response('Erro ao enviar e-mails', { status: 500 })
  }
}
