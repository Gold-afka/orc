import Link from 'next/link'
import { Suspense } from 'react'
import { createClient } from '@supabase/supabase-js'
import { Marca } from '@/components/marca'
import { Rodape } from '@/components/rodape'
import { brl, whatsapp } from '@/lib/formato'
import { CONTATO_EMAIL, CONTATO_WHATSAPP } from '@/lib/site'

export const revalidate = 300

const BENEFICIOS: [string, string][] = [
  ['SINAPI e composições', 'Importe a tabela oficial da CAIXA e lance serviços com a composição aberta.'],
  ['BDI e impostos', 'Cálculo pela fórmula do TCU ou com o percentual que você informar.'],
  ['Medição na planta', 'Abra o PDF do projeto e meça comprimentos, áreas e quantidades na tela.'],
  ['Calculadoras de materiais', 'Tijolo, concreto, piso, telha, tinta e outras contas do dia a dia da obra.'],
  ['Proposta em PDF', 'Capa, escopo, seus dados, os do cliente e todos os itens organizados.'],
  ['Diário de obra', 'Clima, equipe, serviços, ocorrências e fotos, com relatório em PDF.'],
  ['Salvo na sua conta', 'Comece no computador e continue no celular, direto da obra.'],
  ['Login individual', 'Só você vê seus orçamentos, clientes e preços.'],
]
const PASSOS: [string, string][] = [
  ['Crie sua conta', 'Leva um minuto e não pede cartão.'],
  ['Monte seu orçamento', 'Adicione itens, BDI e impostos.'],
  ['Envie para o cliente', 'Mande o PDF por WhatsApp ou e-mail.'],
  ['Acompanhe sua assinatura', 'Veja o vencimento e renove quando quiser.'],
]
const PERGUNTAS: [string, string][] = [
  ['Como funciona a degustação?', 'São 15 dias grátis com acesso completo, contados da confirmação do e-mail. Não pede cartão e não gera cobrança automática.'],
  ['E depois dos 15 dias?', 'Para continuar criando orçamentos e gerando PDF, você ou sua empresa precisa comprar um plano. O que você já fez continua salvo.'],
  ['O que acontece quando a assinatura vence?', 'Você ainda consulta seus dados, mas não cria, edita nem gera PDF. Nada é apagado e, quando você paga, tudo volta como estava.'],
  ['Quais são as formas de pagamento?', 'Pix, boleto ou cartão de crédito, processados pelo Asaas.'],
  ['Posso cancelar?', 'Sim, na tela Minha assinatura. Você continua usando até o fim do período já pago.'],
  ['Outras pessoas veem meus orçamentos?', 'Não. Cada usuário só acessa os próprios dados. Seu cliente só vê o PDF que você enviar.'],
]
const EXEMPLO: [string, string, string, string][] = [
  ['Alvenaria de vedação', '100 m²', '60,00', '6.000,00'],
  ['Reboco interno', '120 m²', '25,00', '3.000,00'],
  ['Limpeza final', '1 vb', '1.000,00', '1.000,00'],
]

async function planos() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } })
  const { data, error } = await supabase.from('plans').select('*')
  if (error) console.error('planos', error.message)
  return ['mensal', 'anual', 'empresa'].flatMap((slug) => data?.filter((p) => p.slug === slug) ?? [])
}

async function Planos() {
  const contato = CONTATO_WHATSAPP ? whatsapp(CONTATO_WHATSAPP, 'Olá! Quero saber sobre o plano Empresa do ConstruOrça.') : `mailto:${CONTATO_EMAIL}`
  return (await planos()).map((p) => (
    <article key={p.id} className="flex flex-col rounded-xl bg-white p-6 text-marinho">
      <h3 className="text-lg font-bold">{p.nome}</h3>
      <p className="mt-3 text-3xl font-extrabold tracking-tight">
        {p.periodo === 'custom' ? 'Sob consulta' : <>{brl(p.preco)}<span className="text-base font-medium text-marinho/70">{p.periodo === 'anual' ? '/ano' : '/mês'}</span></>}
      </p>
      <p className="mt-1 min-h-6 text-marinho/70">{p.periodo === 'anual' && `Equivale a ${brl(p.preco / 12)} por mês`}</p>
      <p className="mb-6 mt-3 flex-1">{p.descricao}.</p>
      {p.periodo === 'custom' ? <a href={contato} className="btn-s">Falar com a gente</a>
        : <Link href="/cadastro" className="btn-p">Começar 15 dias grátis</Link>}
    </article>
  ))
}

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-marinho/10 bg-white px-5">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
          <Marca />
          <nav className="flex items-center gap-1 sm:gap-6" aria-label="Principal">
            {[['#como-funciona', 'Como funciona'], ['#planos', 'Planos'], ['#perguntas', 'Perguntas']].map(([h, t]) => (
              <a key={h} href={h} className="hidden hover:underline md:inline">{t}</a>
            ))}
            <Link href="/login" className="inline-flex min-h-11 items-center px-3 font-semibold hover:underline">Entrar</Link>
            <Link href="/cadastro" className="btn-p btn-sm hidden sm:inline-flex">Começar 15 dias grátis</Link>
          </nav>
        </div>
      </header>
      <main>
        <section className="bg-marinho px-5 pb-16 pt-10 text-white lg:pb-24 lg:pt-16">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">Pare de perder tempo fazendo orçamento no papel</h1>
              <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-white/85">Com o ConstruOrça você monta orçamentos completos, com SINAPI, BDI e impostos, salva tudo na sua conta e manda o PDF para o cliente.</p>
              <Link href="/cadastro" className="btn-p mt-8 min-h-14 w-full px-8 text-lg sm:w-auto">Começar 15 dias grátis</Link>
              <p className="mt-3 text-white/75">Degustação completa, sem cartão. Depois dos 15 dias, é só comprar um plano para continuar.</p>
            </div>
            <figure className="rounded-xl bg-white p-5 text-marinho sm:p-7">
              <figcaption className="flex items-baseline justify-between gap-4 border-b-4 border-laranja pb-3">
                <span className="text-lg font-bold">Reforma residencial</span><span className="text-sm text-marinho/70">Exemplo</span>
              </figcaption>
              <table className="num w-full text-sm sm:text-base">
                <thead className="sr-only"><tr><th>Item</th><th>Quantidade</th><th>Unitário</th><th>Total</th></tr></thead>
                <tbody>{EXEMPLO.map((l) => (
                  <tr key={l[0]} className="border-b border-marinho/10">
                    <td className="py-3 pr-2 font-medium">{l[0]}</td><td className="whitespace-nowrap py-3 pr-2 text-right text-marinho/70">{l[1]}</td>
                    <td className="hidden py-3 pr-2 text-right text-marinho/70 sm:table-cell">{l[2]}</td><td className="py-3 text-right">{l[3]}</td>
                  </tr>))}
                </tbody>
              </table>
              <dl className="num mt-4 grid grid-cols-[1fr_auto] gap-y-1.5">
                <dt>Subtotal</dt><dd className="text-right">R$ 10.000,00</dd>
                <dt>BDI (20%)</dt><dd className="text-right">R$ 2.000,00</dd>
                <dt>Imposto (5%)</dt><dd className="text-right">R$ 600,00</dd>
                <dt className="mt-3 text-lg font-bold">Total</dt><dd className="mt-3 text-right text-2xl font-extrabold">R$ 12.600,00</dd>
              </dl>
            </figure>
          </div>
        </section>

        <section className="bg-white px-5 py-16 lg:py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="tit max-w-[22ch]">Tudo o que o orçamento precisa, sem complicação</h2>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {BENEFICIOS.map(([t, d]) => (
                <li key={t} className="border-t-2 border-marinho pt-4"><h3 className="font-bold">{t}</h3><p className="mt-1.5 text-marinho/80">{d}</p></li>
              ))}
            </ul>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-16 px-5 py-16 lg:py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="tit">Como funciona</h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {PASSOS.map(([t, d], i) => (
                <li key={t} className="flex gap-4 lg:block">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-marinho text-lg font-bold text-white">{i + 1}</span>
                  <div className="lg:mt-4"><h3 className="font-bold">{t}</h3><p className="mt-1 text-marinho/80">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="planos" className="scroll-mt-16 bg-azul px-5 py-16 text-white lg:py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="tit">Planos</h2>
            <p className="mt-2 text-white/85">Experimente tudo por 15 dias grátis. Depois da degustação, escolha um plano para continuar usando.</p>
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              <Suspense fallback={<p>Carregando os planos…</p>}><Planos /></Suspense>
            </div>
          </div>
        </section>

        <section id="perguntas" className="scroll-mt-16 bg-white px-5 py-16 lg:py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="tit">Perguntas frequentes</h2>
            <div className="mt-8 divide-y divide-marinho/15 border-y border-marinho/15">
              {PERGUNTAS.map(([q, r]) => (
                <details key={q} className="group">
                  <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 font-semibold">{q}<span aria-hidden="true" className="text-2xl font-normal group-open:rotate-45">+</span></summary>
                  <p className="max-w-[65ch] pb-5 text-marinho/80">{r}</p>
                </details>
              ))}
            </div>
            <Link href="/cadastro" className="btn-p mt-10 w-full sm:w-auto">Começar 15 dias grátis</Link>
          </div>
        </section>
      </main>
      <Rodape />
    </>
  )
}
