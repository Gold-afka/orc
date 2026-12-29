import 'server-only'

export const asaasConfigurado = () => Boolean(process.env.ASAAS_API_KEY && process.env.ASAAS_API_URL)

/** Erro que o Asaas devolveu, com a mensagem dele em português. */
export class ErroAsaas extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem) }
}

async function chamar<T>(metodo: string, caminho: string, corpo?: object): Promise<T> {
  const r = await fetch(process.env.ASAAS_API_URL!.replace(/\/$/, '') + caminho, {
    method: metodo,
    headers: { access_token: process.env.ASAAS_API_KEY!, 'User-Agent': 'ConstruOrca/1.0', 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  })
  const json = await r.json().catch(() => null)
  if (!r.ok) throw new ErroAsaas(r.status, json?.errors?.[0]?.description ?? `O Asaas respondeu ${r.status}`)
  return json as T
}

export const criarCliente = (c: { name: string; email: string; cpfCnpj: string; mobilePhone?: string; externalReference: string }) =>
  chamar<{ id: string }>('POST', '/customers', c)

export const criarAssinatura = (a: {
  customer: string; billingType: string; value: number; nextDueDate: string
  cycle: 'MONTHLY' | 'YEARLY'; description: string; externalReference: string
}) => chamar<{ id: string }>('POST', '/subscriptions', a)

/** Encerra a recorrência. Se ela já não existe no Asaas, está tudo certo. */
export async function cancelarAssinatura(id: string) {
  try {
    await chamar('DELETE', `/subscriptions/${encodeURIComponent(id)}`)
  } catch (e) {
    if (!(e instanceof ErroAsaas && e.status === 404)) throw e
  }
}

export const cobrancasDaAssinatura = (id: string) =>
  chamar<{ data: { id: string; status: string; invoiceUrl: string; dueDate: string }[] }>('GET', `/subscriptions/${encodeURIComponent(id)}/payments`)
