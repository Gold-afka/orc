import 'server-only'
import { createHash } from 'node:crypto'
import { SITE } from './site'
import { supabaseServico } from './supabase/server'

const LOTE = 100 // limite do Resend por chamada
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** Envia por e-mail os avisos dos últimos 3 dias que ainda não foram enviados. */
export async function enviarAvisosPendentes() {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) return 0
  const db = supabaseServico()
  let enviados = 0
  for (let volta = 0; volta < 20; volta++) {
    const { data, error } = await db.from('notifications').select('id, titulo, mensagem, profiles(nome, email)')
      .is('email_enviado_em', null).gt('criado_em', new Date(Date.now() - 3 * 86_400_000).toISOString()).order('id').limit(LOTE)
    if (error) throw error
    if (!data.length) break
    const ids = data.map((n) => n.id as string)
    const corpo = data.map((n) => {
      const u = n.profiles as unknown as { nome: string; email: string }
      const link = `${SITE}/minha-assinatura`
      return {
        from: `ConstruOrça <${process.env.RESEND_FROM_EMAIL}>`, to: [u.email], subject: n.titulo,
        text: `Olá, ${u.nome}!\n\n${n.mensagem}\n\nMinha assinatura: ${link}\n\nConstruOrça`,
        html: `<div style="font-family:Arial,sans-serif;color:#0B2545;font-size:16px;line-height:1.5;max-width:520px"><p>Olá, ${esc(u.nome)}!</p><p>${esc(n.mensagem)}</p><p><a href="${link}" style="display:inline-block;background:#F77F00;color:#0B2545;font-weight:bold;padding:12px 20px;border-radius:8px;text-decoration:none">Minha assinatura</a></p><p>ConstruOrça</p></div>`,
      }
    })
    const r = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST', body: JSON.stringify(corpo), signal: AbortSignal.timeout(20_000),
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json',
        'Idempotency-Key': createHash('sha256').update(ids.join()).digest('hex'), // repetir o lote não manda de novo
      },
    })
    if (!r.ok) throw new Error(`Resend respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`)
    const marcado = await db.from('notifications').update({ email_enviado_em: new Date().toISOString() }).in('id', ids)
    if (marcado.error) throw marcado.error
    enviados += ids.length
  }
  return enviados
}
