import '@/app/globals.css'
import { Component, startTransition, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Home from '@/app/page'
import Cadastro from '@/app/cadastro/page'
import Login from '@/app/login/page'
import Recuperar from '@/app/recuperar/page'
import NovaSenha from '@/app/nova-senha/page'
import Confirme from '@/app/confirme-email/page'
import Termos from '@/app/termos/page'
import Privacidade from '@/app/privacidade/page'
import Proibido from '@/app/proibido/page'
import Layout from '@/app/(app)/layout'
import Painel from '@/app/(app)/painel/page'
import ConstruOrca from '@/app/(app)/construorca/page'
import Orcamentos from '@/app/(app)/orcamentos/page'
import Novo from '@/app/(app)/orcamentos/novo/page'
import Editar from '@/app/(app)/orcamentos/[id]/page'
import Ver from '@/app/(app)/orcamentos/[id]/ver/page'
import Clientes from '@/app/(app)/clientes/page'
import Precos from '@/app/(app)/precos/page'
import Assinatura from '@/app/(app)/minha-assinatura/page'
import Conta from '@/app/(app)/conta/page'
import Avisos from '@/app/(app)/avisos/page'
import Treinamento from '@/app/(app)/treinamento/page'
import AdminTreinamento from '@/app/(app)/admin/treinamento/page'
import Admin from '@/app/(app)/admin/page'
import { lerOrcamento, lerPorLink } from '@/app/(app)/orcamentos/dados'
import { brl } from '@/lib/formato'
import { abrir, cliente, raiz, reiniciar, sessao } from './banco.js'
import { Ir, ir, N, rota } from './nav.js'
import { eventoAsaas } from './servicos.js'
import { exigirAcesso } from './sessao.js'

async function Fatura() {
  const [p] = sessao.id ? await raiz(`select valor from payments where user_id = $1 and status in ('pending', 'overdue') order by criado_em desc limit 1`, [sessao.id]) : []
  const simular = (e) => async () => { await eventoAsaas(e); ir('/minha-assinatura') }
  return <main className="mx-auto max-w-lg px-4 py-10"><div className="cartao"><h1 className="tit">Pagamento simulado</h1>
    {p ? <><p className="mt-3">Na versão definitiva, aqui abre a fatura do Asaas, com Pix, boleto ou cartão. Nada é cobrado neste teste.</p>
      <p className="mt-4 text-lg font-bold">{brl(p.valor)}</p>
      <button className="btn-p mt-5 w-full" onClick={simular('PAYMENT_RECEIVED')}>Simular pagamento aprovado</button>
      <button className="btn-s mt-3 w-full" onClick={simular('PAYMENT_OVERDUE')}>Simular fatura atrasada</button></> : <p className="mt-3">Não há fatura a pagar.</p>}
    <a className="btn-s mt-3 w-full" href="/minha-assinatura">Voltar</a></div></main>
}

/** O mesmo PDF da plataforma, gerado no navegador. */
async function baixarPdf(url) {
  const [, id] = url.split('/').filter(Boolean)
  let o
  if (url.startsWith('/p/')) o = await lerPorLink(cliente('service_role'), id)
  else o = await lerOrcamento((await exigirAcesso()).supabase, id)
  N.recado('Gerando o PDF…')
  const [{ pdf }, { Folha, nomeArquivo }] = await Promise.all([import('@react-pdf/renderer'), import('@/lib/pdf')])
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await pdf(<Folha o={o} />).toBlob()), download: nomeArquivo(o) + '.pdf' })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); N.recado('PDF baixado.')
}

const FORA = { '/': Home, '/cadastro': Cadastro, '/login': Login, '/nova-senha': NovaSenha, '/recuperar': Recuperar, '/confirme-email': Confirme, '/termos': Termos, '/privacidade': Privacidade, '/fatura': Fatura, '/proibido': Proibido }
const DENTRO = { '/painel': Painel, '/construorca': ConstruOrca, '/orcamentos': Orcamentos, '/orcamentos/novo': Novo, '/clientes': Clientes, '/precos': Precos, '/minha-assinatura': Assinatura, '/conta': Conta, '/avisos': Avisos, '/admin': Admin, '/treinamento': Treinamento, '/admin/treinamento': AdminTreinamento }
async function montar(r) {
  const [c, q] = r.split('?')
  if (c.startsWith('/p/')) { await baixarPdf(c); return <main className="p-8 text-center"><p>O PDF do orçamento foi baixado.</p><a className="btn-s mt-4" href="/">Ir para o início</a></main> }
  const m = c.match(/^\/orcamentos\/([0-9a-f-]{36})(\/ver)?$/)
  const P = m ? (m[2] ? Ver : Editar) : DENTRO[c] ?? FORA[c] ?? Home
  const el = await P({ params: Promise.resolve({ id: m?.[1] }), searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(q))) })
  return m || DENTRO[c] ? Layout({ children: el }) : el
}
class Rede extends Component {
  state = {}
  static getDerivedStateFromError(e) { return { e } }
  render() { return !this.state.e ? this.props.children : this.state.e instanceof Ir ? null : <p className="p-8">Algo deu errado nesta tela. <a className="underline" href="/painel">Voltar ao início</a></p> }
}
function Barra({ r }) {
  if (r === '/construorca') return null // o aplicativo ocupa a tela toda
  const b = 'min-h-11 whitespace-nowrap px-2 font-semibold underline underline-offset-4'
  const vencer = async () => { await raiz(`update subscriptions set vencimento = now() - interval '1 day' where user_id = $1`, [sessao.id]); N.atualizar(true) }
  const confirmar = async () => {
    const e = sessionStorage.getItem('confirmar')
    const [u] = await raiz('update auth.users set email_confirmed_at = now() where email = $1 and email_confirmed_at is null returning id', [e])
    if (u) { sessao.id = u.id; ir('/painel') } else ir('/login')
  }
  return <div className="bg-laranja text-sm text-marinho print:hidden"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-2">
    <p className="px-2 py-2"><strong>Versão de teste.</strong> Contas e dados ficam só neste navegador. Não use sua senha pessoal.{r.startsWith('/minha-assinatura') && ' CPF para teste: 529.982.247-25.'}</p>
    <div className="flex flex-wrap">
      {sessionStorage.getItem('confirmar') && !sessao.id && /^\/(confirme-email|login)/.test(r) && <button className={b} onClick={confirmar}>Simular e-mail confirmado</button>}
      {sessao.id && <button className={b} onClick={vencer}>Simular vencimento</button>}
      <button className={b} onClick={() => confirm('Apagar as contas e os dados de teste deste navegador?') && reiniciar()}>Recomeçar</button>
    </div></div></div>
}
function App() {
  const [t, setT] = useState({ n: 0, r: '/', el: null }), [msg, setMsg] = useState('')
  useEffect(() => {
    let vez = 0, n = 0, h
    const mostrar = async (nova) => {
      const v = ++vez, r = rota()
      if (nova) n++
      const k = n
      try { const el = await montar(r); if (v === vez) { startTransition(() => setT({ n: k, r, el })); if (nova) scrollTo(0, 0) } }
      catch (e) { if (!(e instanceof Ir)) { console.error(e); N.recado('Algo deu errado. Tente de novo.') } }
    }
    N.atualizar = (nova) => { if (nova || !/^\/(orcamentos\/[\w-]+|construorca)$/.test(rota())) mostrar(nova) } // o editor guarda o próprio estado
    N.recado = (m) => { setMsg(m); clearTimeout(h); h = setTimeout(() => setMsg(''), 4000) }
    // O editor troca o endereço ao salvar um orçamento novo, sem recarregar a tela.
    const trocar = history.replaceState.bind(history)
    history.replaceState = (a, b, u) => trocar(a, b, typeof u === 'string' && u.startsWith('/') ? '#' + u : u)
    const clique = (e) => {
      const a = e.target.closest?.('a[href]'); if (!a || a.download) return
      const u = a.getAttribute('href')
      if (u.startsWith('#')) { e.preventDefault(); document.getElementById(u.slice(1))?.scrollIntoView(); return }
      if (u.includes('fatura.teste')) { e.preventDefault(); return ir('/fatura') }
      if (!u.startsWith('/')) return
      e.preventDefault()
      if (u.startsWith('/admin/relatorio')) return N.recado('Na versão definitiva, este botão baixa a planilha.')
      if (u.endsWith('/pdf')) return baixarPdf(u).catch((x) => { if (!(x instanceof Ir)) { console.error(x); N.recado('Não foi possível gerar o PDF.') } })
      ir(u)
    }
    const enviar = (e) => { if (e.defaultPrevented) return; e.preventDefault(); if (e.target.getAttribute('role') === 'search') ir(rota().split('?')[0] + '?' + new URLSearchParams(new FormData(e.target))) }
    document.addEventListener('click', clique); document.addEventListener('submit', enviar); addEventListener('hashchange', () => mostrar(true))
    mostrar(true)
  }, [])
  return <><Barra r={t.r} /><Rede key={t.n}>{t.el}</Rede>
    {msg && <p role="status" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-lg bg-marinho px-4 py-3 text-center font-medium text-white">{msg}</p>}</>
}
abrir().then(() => createRoot(document.getElementById('app'), {
  onCaughtError(e) { if (!(e instanceof Ir)) console.error(e) }, onRecoverableError(e) { if (!(e.cause instanceof Ir)) console.error(e) },
}).render(<App />), (e) => { console.error(e); document.getElementById('app').innerHTML = '<p style="font-family:system-ui;padding:3rem 1rem;text-align:center">Este navegador não conseguiu abrir a versão de teste. Atualize-o ou tente pelo Chrome.</p>' })
