'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { asaasConfigurado, cancelarAssinatura, cobrancasDaAssinatura, criarAssinatura, criarCliente, ErroAsaas } from '@/lib/asaas'
import { hoje } from '@/lib/formato'
import { exigirLogin } from '@/lib/sessao'
import { supabaseServico } from '@/lib/supabase/server'
import { digitado, lerDocumento, type Estado } from '@/lib/validacao'

const METODOS = ['PIX', 'BOLETO', 'CREDIT_CARD']
const AGUARDE = 'Sua assinatura acabou de mudar em outra tela. Atualize a página e tente de novo.'
const FALHOU = 'Não foi possível falar com o sistema de pagamento. Tente de novo em alguns minutos.'

type Banco = ReturnType<typeof supabaseServico>

/** Encerra no Asaas a assinatura em aberto, se houver, e marca aqui. O período já pago continua valendo. */
async function encerrarAberta(db: Banco, user: string, asaasId: string | null) {
  if (!asaasId) return
  await cancelarAssinatura(asaasId)
  const { error } = await db.rpc('encerrar_assinatura', { p_user: user })
  if (error) throw error
}

export async function assinar(_: Estado, form: FormData): Promise<Estado> {
  const campos = digitado(form)
  const { id: user, eu } = await exigirLogin()
  if (eu.situacao === 'suspended') return { erro: 'Sua conta está suspensa. Fale com o suporte.', campos }
  if (!asaasConfigurado()) return { erro: 'O pagamento ainda não está disponível. Fale com o suporte.', campos }
  const metodo = String(form.get('metodo'))
  if (!METODOS.includes(metodo)) return { erro: 'Escolha a forma de pagamento.', campos }

  const db = supabaseServico()
  const [{ data: plano }, { data: u }, { data: s }] = await Promise.all([
    db.from('plans').select('*').eq('slug', String(form.get('plano'))).eq('ativo', true).neq('periodo', 'custom').maybeSingle(),
    db.from('profiles').select('nome, email, telefone').eq('id', user).single(),
    db.from('subscriptions').select('*').eq('user_id', user).maybeSingle(),
  ])
  if (!plano || !u) return { erro: 'Escolha um plano.', campos }
  if (!s) return { erro: 'Confirme seu e-mail antes de assinar.', campos }

  // Reserva a vez: dois cliques seguidos não criam duas assinaturas no Asaas.
  const vez = await db.from('subscriptions').update({ atualizado_em: new Date().toISOString() })
    .eq('id', s.id).eq('atualizado_em', s.atualizado_em).select('id')
  if (vez.error || !vez.data.length) return { erro: AGUARDE, campos }

  let fatura: string | undefined
  try {
    let customer = s.asaas_customer_id as string | null
    if (!customer) {
      const documento = lerDocumento(String(form.get('documento') ?? ''))
      if (!documento) return { erro: 'CPF ou CNPJ inválido.', campos }
      const fone = u.telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
      customer = (await criarCliente({
        name: u.nome, email: u.email, cpfCnpj: documento, externalReference: user, ...(fone.length === 11 && { mobilePhone: fone }),
      })).id
      const [r1, r2] = await Promise.all([
        db.from('profiles').update({ documento }).eq('id', user),
        db.from('subscriptions').update({ asaas_customer_id: customer }).eq('id', s.id),
      ])
      if (r1.error || r2.error) throw r1.error ?? r2.error
    }

    await encerrarAberta(db, user, s.asaas_subscription_id)

    // A primeira fatura vence quando o acesso atual terminar. Pagar antes soma ao que falta, sem perder dias.
    const fim = eu.acesso && eu.vencimento ? new Date(eu.vencimento).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) : ''
    const asaasId = (await criarAssinatura({
      customer, billingType: metodo, value: Number(plano.preco), nextDueDate: fim > hoje() ? fim : hoje(),
      cycle: plano.periodo === 'anual' ? 'YEARLY' : 'MONTHLY',
      description: `ConstruOrça, plano ${plano.nome}`, externalReference: `${s.id}:${plano.slug}`,
    })).id
    const salvo = await db.from('subscriptions').update({ asaas_subscription_id: asaasId }).eq('id', s.id)
    if (salvo.error) {
      await cancelarAssinatura(asaasId) // sem o código guardado, ela cobraria sem ninguém conseguir cancelar
      throw salvo.error
    }

    // O webhook também grava a cobrança. Aqui é só para levar a pessoa direto à fatura.
    const cobranca = (await cobrancasDaAssinatura(asaasId).catch(() => null))?.data[0]
    if (cobranca) {
      fatura = cobranca.invoiceUrl
      await db.from('payments').upsert({
        user_id: user, subscription_id: s.id, valor: plano.preco, vencimento: cobranca.dueDate,
        metodo, asaas_payment_id: cobranca.id, fatura_url: fatura,
      }, { onConflict: 'asaas_payment_id', ignoreDuplicates: true })
    }
  } catch (e) {
    console.error('assinar', e instanceof Error ? e.message : e)
    return { erro: e instanceof ErroAsaas && e.status === 400 ? e.message : FALHOU, campos }
  }
  revalidatePath('/minha-assinatura')
  if (fatura?.startsWith('https://')) redirect(fatura)
  return { ok: 'Assinatura criada. A fatura aparece no histórico em instantes.' }
}

export async function cancelar(): Promise<Estado> {
  const { supabase, id } = await exigirLogin()
  try {
    const { data: s, error } = await supabase.from('subscriptions').select('asaas_subscription_id').eq('user_id', id).single()
    if (error) throw error
    await encerrarAberta(supabaseServico(), id, s.asaas_subscription_id)
  } catch (e) {
    console.error('cancelar', e instanceof Error ? e.message : e)
    return { erro: 'Não foi possível cancelar agora. Nada foi alterado, tente de novo em alguns minutos.' }
  }
  revalidatePath('/', 'layout')
  return { ok: 'Assinatura cancelada. Não haverá novas cobranças.' }
}
