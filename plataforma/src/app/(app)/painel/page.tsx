import Link from 'next/link'
import { Vazio } from '@/components/lista'
import { brl, data, SITUACOES, STATUS_ORC } from '@/lib/formato'
import { exigirLogin } from '@/lib/sessao'

export const metadata = { title: 'Início' }

export default async function Painel() {
  const { supabase, eu } = await exigirLogin()
  const { data: recentes, error } = await supabase.from('budgets')
    .select('id, numero, titulo, cliente:cliente_nome, total, status, atualizado_em').order('atualizado_em', { ascending: false }).limit(5)
  if (error) throw error
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="tit">Olá, {eu.nome.split(' ')[0]}</h1>
      </div>
      {eu.situacao === 'trial' && eu.acesso && !eu.admin && (
        <p className="mt-4 rounded-xl bg-laranja/15 px-4 py-3">
          <strong>Degustação grátis até {data(eu.vencimento)}.</strong> Depois dessa data, é preciso comprar um plano para continuar usando.{' '}
          <Link href="/minha-assinatura" className="font-semibold underline">Ver planos</Link>
        </p>
      )}
      <div className="mt-5 grid gap-4 md:grid-cols-[1.5fr_1fr]">
        <section className="flex flex-col items-start rounded-xl bg-marinho p-5 text-white sm:p-6">
          <h2 className="text-xl font-bold">ConstruOrça completo</h2>
          <p className="mb-5 mt-1.5 max-w-[60ch] text-white/85">SINAPI, composições, BDI do TCU, leitura de projetos, calculadoras de materiais, diário de obra e proposta com capa.</p>
          <Link href="/construorca" className="btn-p mt-auto w-full sm:w-auto">Abrir o ConstruOrça</Link>
        </section>
        <section className="cartao flex flex-col items-start sm:p-6">
          <h2 className="text-xl font-bold">Orçamento rápido</h2>
          <p className="mb-5 mt-1.5 text-marinho/80">Itens, BDI, imposto e PDF para mandar na hora.</p>
          <Link href="/orcamentos/novo" className="btn-s mt-auto w-full sm:w-auto">Novo orçamento</Link>
        </section>
      </div>
      <dl className="cartao mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-3">
        <div><dt className="text-marinho/70">Assinatura</dt>
          <dd className="mt-1"><span className={`selo ${SITUACOES[eu.situacao].cor}`}>{eu.admin ? 'Administrador' : SITUACOES[eu.situacao].nome}</span>{eu.plano && <span className="ml-2 font-semibold">{eu.plano}</span>}</dd></div>
        <div><dt className="text-marinho/70">Vencimento</dt><dd className="num mt-1 text-xl font-bold">{eu.admin ? 'Não vence' : data(eu.vencimento)}</dd></div>
        <div><dt className="text-marinho/70">Orçamentos rápidos</dt><dd className="num mt-1 text-xl font-bold">{eu.orcamentos}</dd></div>
      </dl>
      <div className="mt-8 flex items-center justify-between"><h2 className="text-xl font-bold">Orçamentos recentes</h2>
        <Link href="/orcamentos" className="inline-flex min-h-11 items-center underline">Ver todos</Link></div>
      {recentes.length === 0 ? <Vazio>Você ainda não tem orçamentos. Crie o primeiro em poucos minutos.</Vazio> : (
        <ul className="mt-2 divide-y divide-marinho/10 rounded-xl border border-marinho/10 bg-white">
          {recentes.map((o) => (
            <li key={o.id}>
              <Link href={`/orcamentos/${o.id}/ver`} className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 hover:bg-gelo">
                <span className="min-w-0"><span className="block truncate font-semibold">{o.titulo}</span>
                  <span className="block truncate text-sm text-marinho/70">Nº {o.numero}{o.cliente && `, ${o.cliente}`}</span></span>
                <span className="text-right"><span className="num block whitespace-nowrap font-bold">{brl(o.total)}</span>
                  <span className={`selo ${STATUS_ORC[o.status].cor}`}>{STATUS_ORC[o.status].nome}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
