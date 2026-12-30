import { Campo, Formulario, Selecao } from '@/components/form'
import { brl, data, SITUACOES } from '@/lib/formato'
import { exigirLogin } from '@/lib/sessao'
import { assinar, cancelar } from './acoes'

export const metadata = { title: 'Minha assinatura' }

const STATUS: Record<string, string> = { pending: 'A pagar', confirmed: 'Pago', received: 'Pago', overdue: 'Em atraso', refunded: 'Estornado' }
const METODO: Record<string, string> = { PIX: 'Pix', BOLETO: 'Boleto', CREDIT_CARD: 'Cartão de crédito' }

export default async function Assinatura() {
  const { supabase, id, eu } = await exigirLogin()
  const [planos, pagamentos, assinatura] = await Promise.all([
    supabase.from('plans').select('*').neq('periodo', 'custom').order('preco'),
    supabase.from('payments').select('*').order('vencimento', { ascending: false }).limit(60),
    supabase.from('subscriptions').select('plan_id, asaas_customer_id, asaas_subscription_id').eq('user_id', id).maybeSingle(),
  ])
  const erro = planos.error ?? pagamentos.error ?? assinatura.error
  if (erro) throw erro
  const aberta = Boolean(assinatura.data?.asaas_subscription_id)
  const aPagar = pagamentos.data!.filter((p) => ['pending', 'overdue'].includes(p.status) && p.fatura_url).at(-1)
  const suspensa = eu.situacao === 'suspended'
  const opcoes = Object.fromEntries(planos.data!.map((p) => [p.slug, `${p.nome}, ${brl(p.preco)} por ${p.periodo === 'anual' ? 'ano' : 'mês'}`]))
  return (
    <>
      <h1 className="tit">Minha assinatura</h1>
      {!eu.acesso && (
        <div role="alert" className="mt-5 rounded-xl border-2 border-alerta bg-white p-5">
          <p className="text-lg font-bold text-alerta">{suspensa ? 'Sua conta está suspensa' : eu.vencimento ? `${eu.plano ? 'Seu acesso venceu' : 'Sua degustação de 15 dias terminou'} em ${data(eu.vencimento)}` : 'Seu acesso está bloqueado'}</p>
          <p className="mt-1">{suspensa ? 'Fale com o suporte para resolver.' : <>
            {eu.orcamentos === 1 ? 'Seu orçamento continua salvo' : eu.orcamentos > 1 ? `Seus ${eu.orcamentos} orçamentos continuam salvos` : 'Seus dados continuam salvos'} e o acesso volta assim que você comprar um plano e o pagamento for confirmado.</>}</p>
        </div>
      )}
      {eu.acesso && eu.situacao === 'trial' && !eu.admin && (
        <p className="mt-5 rounded-xl bg-laranja/15 px-4 py-3"><strong>Sua degustação grátis vai até {data(eu.vencimento)}.</strong> Para continuar usando depois dessa data, compre um plano abaixo. Quem compra antes não perde os dias que faltam.</p>
      )}
      <dl className="cartao mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
        <div><dt className="text-marinho/70">Plano</dt><dd className="mt-1 font-bold">{eu.plano ?? (eu.admin ? 'Administrador' : 'Degustação de 15 dias')}</dd></div>
        <div><dt className="text-marinho/70">Situação</dt><dd className="mt-1"><span className={`selo ${SITUACOES[eu.situacao].cor}`}>{SITUACOES[eu.situacao].nome}</span></dd></div>
        <div><dt className="text-marinho/70">Início</dt><dd className="num mt-1 font-bold">{data(eu.inicio) || 'Sem data'}</dd></div>
        <div><dt className="text-marinho/70">Vencimento</dt><dd className="num mt-1 font-bold">{data(eu.vencimento) || 'Sem data'}</dd></div>
      </dl>

      {aPagar && !suspensa && (
        <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-laranja/15 p-5">
          <p><strong className="block text-lg">Fatura de {brl(aPagar.valor)}</strong>{aPagar.status === 'overdue' ? 'Venceu' : 'Vence'} em {data(aPagar.vencimento)}</p>
          <a className="btn-p w-full sm:w-auto" href={aPagar.fatura_url} target="_blank" rel="noreferrer">{eu.acesso ? 'Pagar fatura' : 'Pagar e liberar acesso'}</a>
        </section>
      )}

      {!suspensa && !eu.admin && (
        <details className="cartao mt-5" open={!aberta}>
          <summary className="flex min-h-11 items-center text-lg font-bold">{aberta ? 'Trocar plano ou forma de pagamento' : eu.plano ? 'Renovar assinatura' : 'Comprar um plano'}</summary>
          <Formulario acao={assinar} botao="Ir para o pagamento" className="mt-4 grid gap-4 sm:grid-cols-2" classeBotao="btn-p sm:justify-self-start"
            confirmar={aberta ? 'A assinatura atual será encerrada e uma nova será criada. O período já pago continua valendo. Continuar?' : undefined}>
            <Selecao rotulo="Plano" name="plano" opcoes={opcoes} defaultValue={planos.data!.find((p) => p.id === assinatura.data?.plan_id)?.slug ?? 'mensal'} />
            <Selecao rotulo="Forma de pagamento" name="metodo" opcoes={METODO} defaultValue="PIX" />
            {!assinatura.data?.asaas_customer_id && <Campo rotulo="CPF ou CNPJ" name="documento" required maxLength={20} dica="Exigido para emitir a cobrança." />}
            <p className="text-marinho/80 sm:col-span-2">{eu.acesso && eu.vencimento ? `A primeira fatura vence em ${data(eu.vencimento)}. Pagando antes, você não perde os dias que já tem.` : 'O acesso é liberado assim que o pagamento for confirmado. Boleto pode levar até 3 dias úteis.'}</p>
          </Formulario>
        </details>
      )}

      <section className="mt-8">
        <h2 className="text-xl font-bold">Histórico de pagamentos</h2>
        {pagamentos.data!.length === 0 ? <p className="mt-2 text-marinho/70">Nenhum pagamento ainda.</p> : (
          <ul className="mt-3 divide-y divide-marinho/10 rounded-xl border border-marinho/10 bg-white">
            {pagamentos.data!.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <span><span className="num block font-semibold">{brl(p.valor)}</span>
                  <span className="text-sm text-marinho/70">{p.data_pagamento ? `Pago em ${data(p.data_pagamento)}` : `Vencimento ${data(p.vencimento)}`}{METODO[p.metodo] && `, ${METODO[p.metodo]}`}</span></span>
                <span className="text-right"><span className="block font-medium">{STATUS[p.status]}</span>
                  {p.fatura_url && <a className="text-sm underline" href={p.fatura_url} target="_blank" rel="noreferrer">{p.status === 'received' ? 'Comprovante' : 'Ver fatura'}</a>}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {aberta && (
        <section className="mt-8 border-t border-marinho/15 pt-6">
          <h2 className="text-xl font-bold">Cancelar assinatura</h2>
          <p className="mb-4 mt-1 text-marinho/80">As próximas cobranças param. Você usa até o fim do período pago e seus dados continuam salvos.</p>
          <Formulario acao={cancelar} botao="Cancelar assinatura" classeBotao="btn-x" confirmar="Cancelar a assinatura?" />
        </section>
      )}
    </>
  )
}
