'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { asaasConfigurado, cancelarAssinatura, cobrancasDaAssinatura, criarAssinatura, criarCliente, ErroAsaas } from '@/lib/asaas'
import { hoje } from '@/lib/formato'
import { exigirLogin } from '@/lib/sessao'
import { supabaseServico } from '@/lib/supabase/server'
import { digitado, lerDocumento, type Estado } from '@/lib/validacao'

const METODOS = ['PIX', 'BOLETO', 'CREDIT_CARD']
const AGUARDE = 'Já estamos preparando sua cobrança. Espere um minuto e atualize a página.'
const FALHOU = 'Não foi possível falar com o sistema de pagamento. Tente de novo em alguns minutos.'

/** Encerra no Asaas a assinatura em aberto, se houver, e marca aqui. O período já pago continua valendo. */
async function encerrarAberta(db: ReturnType<typeof supabaseServico>, user: string) {
  const { data: aberta, error } = await db.from('subscriptions').select('id, asaas_id, criado_em')
    .eq('user_id', user).not('plan_id', 'is', null).neq('status', 'canceled').maybeSingle()
  if (error) throw error
  if (!aberta) return 'nenhuma'
  if (!aberta.asaas_id && Date.now() - Date.parse(aberta.criado_em) < 60_000) return 'criando'
  if (aberta.asaas_id) await cancelarAssinatura(aberta.asaas_id)
  const r1 = await db.from('subscriptions').update({ status: 'canceled' }).eq('id', aberta.id)
  const r2 = await db.from('payments').update({ status: 'cancelado' }).eq('subscription_id', aberta.id).in('status', ['pendente', 'vencido'])
  if (r1.error || r2.error) throw r1.error ?? r2.error
  return 'encerrada'
}

export async function assinar(_: Estado, form: FormData): Promise<Estado> {
  const campos = digitado(form)
  const { id: user, eu } = await exigirLogin()
  if (eu.situacao === 'suspended') return { erro: 'Sua conta está suspensa. Fale com o suporte.', campos }
  if (!asaasConfigurado()) return { erro: 'O pagamento ainda não está disponível. Fale com o suporte.', campos }
  const metodo = String(form.get('metodo'))
  if (!METODOS.includes(metodo)) return { erro: 'Escolha a forma de pagamento.', campos }

  const db = supabaseServico()
  const [{ data: plano }, { data: u }] = await Promise.all([
    db.from('plans').select('*').eq('id', String(form.get('plano'))).eq('ativo', true).not('preco', 'is', null).maybeSingle(),
    db.from('users').select('nome, email, telefone, documento, asaas_customer_id').eq('id', user).single(),
  ])
  if (!plano || !u) return { erro: 'Escolha um plano.', campos }

  let fatura: string | undefined
  try {
    let customer = u.asaas_customer_id as string | null
    if (!customer) {
      const documento = lerDocumento(String(form.get('documento') ?? ''))
      if (!documento) return { erro: 'CPF ou CNPJ inválido.', campos }
      const fone = (u.telefone ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
      customer = (await criarCliente({
        name: u.nome, email: u.email, cpfCnpj: documento, externalReference: user, ...(fone.length === 11 && { mobilePhone: fone }),
      })).id
      const { error } = await db.from('users').update({ documento, asaas_customer_id: customer }).eq('id', user)
      if (error) throw error
    }

    if (await encerrarAberta(db, user) === 'criando') return { erro: AGUARDE, campos }
    const { data: nova, error } = await db.from('subscriptions')
      .insert({ user_id: user, plan_id: plano.id, periodo: plano.periodo, valor: plano.preco }).select('id').single()
    if (error?.code === '23505') return { erro: AGUARDE, campos }
    if (error) throw error

    // A primeira fatura vence quando o acesso atual terminar, então pagar antes não perde dias.
    const fim = eu.acesso && eu.vencimento ? new Date(eu.vencimento).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) : ''
    let asaasId: string
    try {
      asaasId = (await criarAssinatura({
        customer, billingType: metodo, value: Number(plano.preco), nextDueDate: fim > hoje() ? fim : hoje(),
        cycle: plano.periodo === 'anual' ? 'YEARLY' : 'MONTHLY',
        description: `OAP Orça, plano ${plano.nome}`, externalReference: nova.id,
      })).id
    } catch (e) {
      // Mantém a linha: se o Asaas criou mesmo assim, o pagamento ainda é reconhecido pela referência.
      await db.from('subscriptions').update({ status: 'canceled' }).eq('id', nova.id)
      throw e
    }
    const salvo = await db.from('subscriptions').update({ asaas_id: asaasId }).eq('id', nova.id)
    if (salvo.error) console.error('assinatura sem asaas_id', nova.id, asaasId, salvo.error.message)

    // O webhook também grava a cobrança. Aqui é só para levar a pessoa direto à fatura.
    const cobranca = (await cobrancasDaAssinatura(asaasId).catch(() => null))?.data[0]
    if (cobranca) {
      fatura = cobranca.invoiceUrl
      await db.from('payments').upsert({
        user_id: user, subscription_id: nova.id, valor: plano.preco, vencimento: cobranca.dueDate,
        metodo, status: 'pendente', asaas_id: cobranca.id, fatura_url: fatura,
      }, { onConflict: 'asaas_id', ignoreDuplicates: true })
    }
  } catch (e) {
    console.error('assinar', e instanceof Error ? e.message : e)
    return { erro: e instanceof ErroAsaas && e.status === 400 ? e.message : FALHOU, campos }
  }
  revalidatePath('/assinatura')
  if (fatura?.startsWith('https://')) redirect(fatura)
  return { ok: 'Assinatura criada. A fatura aparece no histórico em instantes.' }
}

export async function cancelar(): Promise<Estado> {
  const { id } = await exigirLogin()
  try {
    const r = await encerrarAberta(supabaseServico(), id)
    if (r === 'criando') return { erro: AGUARDE }
  } catch (e) {
    console.error('cancelar', e instanceof Error ? e.message : e)
    return { erro: 'Não foi possível cancelar agora. Nada foi alterado, tente de novo em alguns minutos.' }
  }
  revalidatePath('/', 'layout')
  return { ok: 'Assinatura cancelada. Não haverá novas cobranças.' }
}
