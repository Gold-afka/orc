import Link from 'next/link'
import { Campo, Enviar, Formulario } from '@/components/form'
import { Busca, pagina, Paginas, Vazio } from '@/components/lista'
import { exigirAcesso } from '@/lib/sessao'
import { termo } from '@/lib/validacao'
import { excluirCliente, salvarCliente } from './acoes'

export const metadata = { title: 'Clientes' }

type Cliente = { id: string; nome: string; telefone: string | null; email: string | null; endereco: string | null; budgets: { count: number }[] }

function Ficha({ c }: { c?: Cliente }) {
  return (
    <Formulario acao={salvarCliente} botao="Salvar cliente" className="mt-4 grid gap-4 sm:grid-cols-2" classeBotao="btn-p sm:justify-self-start">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Campo rotulo="Nome" name="nome" required maxLength={120} defaultValue={c?.nome} />
      <Campo rotulo="Telefone" name="telefone" type="tel" maxLength={30} defaultValue={c?.telefone ?? ''} />
      <Campo rotulo="E-mail" name="email" type="email" defaultValue={c?.email ?? ''} />
      <Campo rotulo="Endereço" name="endereco" maxLength={300} defaultValue={c?.endereco ?? ''} />
    </Formulario>
  )
}

export default async function Clientes({ searchParams }: PageProps<'/clientes'>) {
  const sp = await searchParams
  const q = termo(String(sp.q ?? ''))
  const { n, de, ate } = pagina(sp.p)
  const { supabase } = await exigirAcesso()
  let consulta = supabase.from('clients').select('id, nome, telefone, email, endereco, budgets(count)', { count: 'exact' })
  if (q) consulta = consulta.ilike('nome', `%${q}%`)
  const { data, count, error } = await consulta.order('nome').range(de, ate)
  if (error) throw error
  const lista = data as Cliente[]
  return (
    <>
      <h1 className="tit">Clientes</h1>
      <details key={`novo${count}`} className="cartao mt-5" open={count === 0 && !q}><summary className="flex min-h-11 items-center text-lg font-bold">Adicionar cliente</summary><Ficha /></details>
      <Busca valor={q} placeholder="Buscar cliente" />
      {lista.length === 0 ? <Vazio>{q ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}</Vazio> : (
        <ul className="mt-5 space-y-3">
          {lista.map((c) => (
            <li key={`${c.id}${c.nome}${c.telefone}${c.email}${c.endereco}`} className="cartao">
              <p className="text-lg font-bold">{c.nome}</p>
              <p className="break-words text-marinho/80">{[c.telefone, c.email, c.endereco].filter(Boolean).join(' · ') || 'Sem contato cadastrado'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link className="btn-s btn-sm" href={`/orcamentos?cliente=${c.id}`}>Orçamentos ({c.budgets[0]?.count ?? 0})</Link>
                <Link className="btn-s btn-sm" href={`/orcamentos/novo?cliente=${c.id}`}>Novo orçamento</Link>
                <form action={excluirCliente}><input type="hidden" name="id" value={c.id} />
                  <Enviar className="btn-x btn-sm" confirmar={`Excluir ${c.nome}? Os orçamentos dele continuam salvos.`}>Excluir</Enviar></form>
              </div>
              <details className="mt-2"><summary className="inline-flex min-h-11 items-center underline">Editar dados</summary><Ficha c={c} /></details>
            </li>
          ))}
        </ul>
      )}
      <Paginas n={n} total={count ?? 0} base="/clientes" busca={q ? { q } : {}} />
    </>
  )
}
