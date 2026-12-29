import Link from 'next/link'
import { Enviar } from '@/components/form'
import { Busca, pagina, Paginas, Vazio } from '@/components/lista'
import { brl, data, STATUS_ORC } from '@/lib/formato'
import { exigirLogin } from '@/lib/sessao'
import { termo } from '@/lib/validacao'
import { duplicar, excluir } from './acoes'

export const metadata = { title: 'Meus orçamentos' }

export default async function Orcamentos({ searchParams }: PageProps<'/orcamentos'>) {
  const sp = await searchParams
  const q = termo(String(sp.q ?? ''))
  const cliente = /^[0-9a-f-]{36}$/.test(String(sp.cliente)) ? String(sp.cliente) : ''
  const { n, de, ate } = pagina(sp.p)
  const { supabase } = await exigirLogin()
  let consulta = supabase.from('budgets').select('id, numero, titulo, cliente:cliente_nome, data:data_emissao, total, status', { count: 'exact' })
  if (q) consulta = consulta.or(`titulo.ilike.%${q}%,cliente_nome.ilike.%${q}%`)
  if (cliente) consulta = consulta.eq('client_id', cliente)
  const { data: lista, count, error } = await consulta.order('atualizado_em', { ascending: false }).range(de, ate)
  if (error) throw error
  const acao = 'btn-s btn-sm'
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="tit">Meus orçamentos</h1>
        <Link href="/orcamentos/novo" className="btn-p w-full sm:w-auto">Novo orçamento</Link>
      </div>
      <Busca valor={q} placeholder="Buscar por título ou cliente">{cliente && <input type="hidden" name="cliente" value={cliente} />}</Busca>
      {cliente && <p className="mt-3">Mostrando só os orçamentos de um cliente. <Link className="underline" href="/orcamentos">Ver todos</Link></p>}
      {lista.length === 0 ? <Vazio>{q || cliente ? 'Nenhum orçamento encontrado.' : 'Você ainda não tem orçamentos.'}</Vazio> : (
        <ul className="mt-5 space-y-3">
          {lista.map((o) => (
            <li key={o.id} className="cartao">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link href={`/orcamentos/${o.id}/ver`} className="text-lg font-bold hover:underline">{o.titulo}</Link>
                  <p className="text-marinho/70">Nº {o.numero}, {data(o.data)}{o.cliente && `, ${o.cliente}`}</p>
                </div>
                <div className="text-right"><p className="num whitespace-nowrap text-lg font-bold">{brl(o.total)}</p>
                  <span className={`selo ${STATUS_ORC[o.status].cor}`}>{STATUS_ORC[o.status].nome}</span></div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link className={acao} href={`/orcamentos/${o.id}/ver`}>Abrir</Link>
                <Link className={acao} href={`/orcamentos/${o.id}`}>Editar</Link>
                <a className={acao} href={`/orcamentos/${o.id}/pdf`} target="_blank">PDF</a>
                <form action={duplicar}><input type="hidden" name="id" value={o.id} /><Enviar className={acao}>Duplicar</Enviar></form>
                <form action={excluir}><input type="hidden" name="id" value={o.id} /><Enviar className="btn-x btn-sm" confirmar={`Excluir o orçamento "${o.titulo}"? Não dá para desfazer.`}>Excluir</Enviar></form>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Paginas n={n} total={count ?? 0} base="/orcamentos" busca={{ ...(q && { q }), ...(cliente && { cliente }) }} />
    </>
  )
}
