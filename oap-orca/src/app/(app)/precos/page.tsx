import { Campo, Enviar, Formulario } from '@/components/form'
import { Busca, pagina, Paginas, Vazio } from '@/components/lista'
import { brl, paraCampoValor } from '@/lib/formato'
import { exigirAcesso } from '@/lib/sessao'
import { termo } from '@/lib/validacao'
import { excluirPreco, salvarPreco } from './acoes'

export const metadata = { title: 'Banco de preços' }

type Preco = { id: string; descricao: string; unidade: string; preco: number; global: boolean }

function Ficha({ p, admin }: { p?: Preco; admin: boolean }) {
  return (
    <Formulario acao={salvarPreco} botao="Salvar item" className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-[1fr_7rem_9rem]" classeBotao="btn-p col-span-full sm:justify-self-start">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="col-span-2 sm:col-span-1"><Campo rotulo="Descrição" name="descricao" required maxLength={500} defaultValue={p?.descricao} /></div>
      <Campo rotulo="Unidade" name="unidade" required maxLength={12} defaultValue={p?.unidade ?? 'un'} />
      <Campo rotulo="Preço (R$)" name="preco" required inputMode="decimal" defaultValue={paraCampoValor(p?.preco)} />
      {admin && <label className="col-span-full flex min-h-11 items-center gap-3"><input type="checkbox" name="global" className="size-6 accent-laranja" defaultChecked={p?.global} />Mostrar para todos os usuários</label>}
    </Formulario>
  )
}

export default async function Precos({ searchParams }: PageProps<'/precos'>) {
  const sp = await searchParams
  const q = termo(String(sp.q ?? ''))
  const { n, de, ate } = pagina(sp.p)
  const { supabase, eu } = await exigirAcesso()
  let consulta = supabase.from('price_table').select('id, descricao, unidade, preco, global', { count: 'exact' })
  if (q) consulta = consulta.ilike('descricao', `%${q}%`)
  const { data, count, error } = await consulta.order('descricao').range(de, ate)
  if (error) throw error
  const lista = data as Preco[]
  return (
    <>
      <h1 className="tit">Banco de preços</h1>
      <p className="mt-1 text-marinho/80">Guarde os preços que você mais usa e puxe para o orçamento com um toque.</p>
      <details key={`novo${count}`} className="cartao mt-5" open={count === 0 && !q}><summary className="flex min-h-11 items-center text-lg font-bold">Adicionar item</summary><Ficha admin={eu.admin} /></details>
      <Busca valor={q} placeholder="Buscar item" />
      {lista.length === 0 ? <Vazio>{q ? 'Nenhum item encontrado.' : 'Seu banco de preços está vazio.'}</Vazio> : (
        <ul className="mt-5 divide-y divide-marinho/10 rounded-xl border border-marinho/10 bg-white">
          {lista.map((p) => (
            <li key={`${p.id}${p.descricao}${p.unidade}${p.preco}${p.global}`} className="px-4 py-3">
              <div className="flex items-center justify-between gap-4">
                <p className="min-w-0 break-words font-medium">{p.descricao}{p.global && <span className="selo ml-2 bg-marinho/10">Geral</span>}</p>
                <p className="num whitespace-nowrap font-bold">{brl(p.preco)} <span className="font-normal text-marinho/70">/ {p.unidade}</span></p>
              </div>
              {(!p.global || eu.admin) && (
                <div className="flex flex-wrap items-start gap-x-4">
                  <details className="grow"><summary className="inline-flex min-h-11 items-center underline">Editar</summary><Ficha p={p} admin={eu.admin} /></details>
                  <form action={excluirPreco}><input type="hidden" name="id" value={p.id} /><Enviar className="min-h-11 text-alerta underline" confirmar={`Excluir "${p.descricao}"?`}>Excluir</Enviar></form>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Paginas n={n} total={count ?? 0} base="/precos" busca={q ? { q } : {}} />
    </>
  )
}
