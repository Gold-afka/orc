import Link from 'next/link'
import { Enviar, Formulario } from '@/components/form'
import { Busca, pagina, POR_PAGINA, Vazio } from '@/components/lista'
import { brl, data, SITUACOES, TIPOS, whatsapp } from '@/lib/formato'
import { exigirAdmin } from '@/lib/sessao'
import { termo } from '@/lib/validacao'
import { definirStatus, liberarDias } from './acoes'

export const metadata = { title: 'Administração' }

const FILTROS: [string, string, string][] = [
  ['todos', 'Todos', 'usuarios'], ['ativos', 'Com acesso', 'ativos'], ['teste', 'Em teste', 'teste'],
  ['vencendo', 'Vencendo em 7 dias', 'vencendo'], ['vencidos', 'Vencidos', 'vencidos'], ['suspensos', 'Bloqueados', 'suspensos'],
]
const mes = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
type Resumo = Record<string, number> & { receita: { mes: string; valor: number }[] }
type Usuario = { id: string; nome: string; email: string; telefone: string | null; tipo: string; criado_em: string; situacao: string; plano: string | null; vencimento: string | null; dias: number | null; orcamentos: number; pago: number }

export default async function Admin({ searchParams }: PageProps<'/admin'>) {
  const sp = await searchParams
  const q = termo(String(sp.q ?? ''))
  const filtro = FILTROS.find((f) => f[0] === sp.f)?.[0] ?? 'todos'
  const { n, de } = pagina(sp.p)
  const { supabase } = await exigirAdmin()
  // Busca uma linha a mais só para saber se existe próxima página.
  const [r, u] = await Promise.all([supabase.rpc('admin_resumo'), supabase.rpc('admin_usuarios', { p_busca: q, p_filtro: filtro }).range(de, de + POR_PAGINA)])
  if (r.error || u.error) throw r.error ?? u.error
  const resumo = r.data as Resumo
  const lista = (u.data as Usuario[]).slice(0, POR_PAGINA)
  const url = (o: Record<string, string>) => `/admin?${new URLSearchParams({ ...(q && { q }), f: filtro, ...o })}`
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="tit">Administração</h1>
        <Link href="/admin/treinamento" className="btn-s btn-sm">Vídeos de treinamento</Link></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_20rem]">
        <section className="cartao">
          <h2 className="text-lg font-bold">Receita recebida</h2>
          <table className="num mt-2 w-full"><tbody>
            {resumo.receita.toReversed().map((m) => <tr key={m.mes} className="border-t border-marinho/10 first:border-0"><th className="py-2 text-left font-normal first-letter:uppercase">{mes(m.mes)}</th><td className="py-2 text-right font-semibold">{brl(m.valor)}</td></tr>)}
          </tbody></table>
        </section>
        <section className="cartao">
          <h2 className="text-lg font-bold">Relatórios</h2>
          <p className="mt-1 text-marinho/80">Planilhas em CSV, que abrem no Excel.</p>
          <div className="mt-4 grid gap-2">
            <a className="btn-s" href="/admin/relatorio?tipo=usuarios">Usuários e assinaturas</a>
            <a className="btn-s" href="/admin/relatorio?tipo=pagamentos">Pagamentos</a>
          </div>
        </section>
      </div>

      <h2 className="mt-8 text-xl font-bold">Usuários</h2>
      <nav className="mt-3 flex flex-wrap gap-2" aria-label="Filtro">
        {FILTROS.map(([f, nome, campo]) => (
          <Link key={f} href={url({ f })} aria-current={f === filtro ? 'true' : undefined}
            className={`btn btn-sm ${f === filtro ? 'bg-marinho text-white' : 'border border-marinho/20 bg-white'}`}>{nome} <span className="num font-normal">{resumo[campo]}</span></Link>
        ))}
      </nav>
      <Busca valor={q} placeholder="Buscar por nome ou e-mail"><input type="hidden" name="f" value={filtro} /></Busca>
      {lista.length === 0 ? <Vazio>Nenhum usuário encontrado.</Vazio> : (
        <ul className="mt-5 space-y-3">
          {lista.map((x) => (
            <li key={x.id} className="cartao">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <div className="min-w-0"><p className="text-lg font-bold">{x.nome}</p>
                  <p className="break-all text-marinho/80">{x.email}</p>
                  <p className="text-sm text-marinho/70">{TIPOS[x.tipo]}, desde {data(x.criado_em)}. Orçamentos: {x.orcamentos}. Total pago: {brl(x.pago)}</p></div>
                <div className="sm:text-right"><span className={`selo ${SITUACOES[x.situacao].cor}`}>{SITUACOES[x.situacao].nome}</span>
                  <p className="num mt-1">{x.plano && `${x.plano}, `}{x.vencimento ? `vence em ${data(x.vencimento)}` : 'sem acesso'}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap items-start gap-2">
                {x.telefone && <a className="btn-s btn-sm" target="_blank" rel="noreferrer" href={whatsapp(x.telefone, `Olá, ${x.nome.split(' ')[0]}!`)}>WhatsApp</a>}
                <form action={definirStatus}><input type="hidden" name="id" value={x.id} />
                  {x.situacao === 'suspended'
                    ? <><input type="hidden" name="status" value="ativo" /><Enviar className="btn-s btn-sm">Liberar</Enviar></>
                    : <><input type="hidden" name="status" value="bloqueado" /><Enviar className="btn-x btn-sm" confirmar={`Bloquear ${x.nome}? O acesso para na hora, mas a cobrança no Asaas não é cancelada.`}>Bloquear</Enviar></>}
                </form>
                <Formulario acao={liberarDias} botao="Liberar dias" className="flex flex-wrap items-center gap-2" classeBotao="btn-s btn-sm">
                  <input type="hidden" name="id" value={x.id} />
                  <input className="campo num min-h-11 w-20" type="number" name="dias" min={1} max={366} defaultValue={7} aria-label={`Dias de cortesia para ${x.nome}`} />
                </Formulario>
              </div>
            </li>
          ))}
        </ul>
      )}
      <nav className="mt-5 flex justify-center gap-3" aria-label="Páginas">
        {n > 0 && <Link className="btn-s btn-sm" href={url({ p: String(n) })}>Anterior</Link>}
        {u.data.length > POR_PAGINA && <Link className="btn-s btn-sm" href={url({ p: String(n + 2) })}>Próxima</Link>}
      </nav>
    </>
  )
}
