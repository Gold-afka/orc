// Login, pagamento e e-mail simulados. O resto (telas, contas, regras e banco) é o da plataforma.
import { cliente, confere, embaralhar, raiz, sessao } from './banco.js'

const erro = (code, status = 400) => ({ data: {}, error: { code, status, message: code } })
const auth = {
  async signUp({ email, password, options }) {
    const r = await raiz('insert into auth.users (email, raw_user_meta_data, senha) values ($1, $2, $3) on conflict do nothing returning id',
      [email, JSON.stringify(options.data), await embaralhar(password)])
    sessionStorage.setItem('confirmar', email)
    return r.length ? { data: {}, error: null } : erro('user_already_exists')
  },
  async signInWithPassword({ email, password }) {
    const [u] = await raiz('select * from auth.users where email = $1', [email])
    if (!u || !(await confere(password, u.senha))) return erro('invalid_credentials')
    if (!u.email_confirmed_at) { sessionStorage.setItem('confirmar', email); return erro('email_not_confirmed') }
    sessao.id = u.id
    return { data: {}, error: null }
  },
  async updateUser({ password }) { await raiz('update auth.users set senha = $2 where id = $1', [sessao.id, await embaralhar(password)]); return { data: {}, error: null } },
  async resend() { return { error: null } },
  async resetPasswordForEmail() { return { error: null } },
  async signOut() { sessao.id = null; return { error: null } },
}
const usuario = { ...cliente('authenticated'), auth }
export const supabaseUsuario = async () => usuario, supabaseServico = () => cliente('service_role')
export const supabaseNavegador = () => usuario, createClient = () => usuario

export const asaasConfigurado = () => true
export class ErroAsaas extends Error {}
export const criarCliente = async () => ({ id: 'cus_teste' }), cancelarAssinatura = async () => {}
const pedidos = {}
export const criarAssinatura = async (a) => { const id = 'sub_' + Date.now(); pedidos[id] = a; return { id } }
export const cobrancasDaAssinatura = async (id) => ({ data: [{ id: 'pay_' + id, dueDate: pedidos[id].nextDueDate, invoiceUrl: 'https://fatura.teste/' }] })

/** Manda para o banco o mesmo evento que o webhook do Asaas mandaria. */
export async function eventoAsaas(event) {
  const [p] = await raiz(`select g.*, s.id sid, s.asaas_subscription_id, case when g.valor > 100 then 'anual' else 'mensal' end plano
    from payments g join subscriptions s on s.user_id = g.user_id where g.user_id = $1 and g.status in ('pending', 'overdue') order by g.criado_em desc limit 1`, [sessao.id])
  if (!p) return
  await raiz('select processar_evento_asaas($1)', [JSON.stringify({ id: 'evt_' + crypto.randomUUID(), event, payment: {
    id: p.asaas_payment_id, subscription: p.asaas_subscription_id, externalReference: `${p.sid}:${p.plano}`, value: Number(p.valor), billingType: p.metodo, dueDate: p.vencimento, invoiceUrl: p.fatura_url } })])
}
