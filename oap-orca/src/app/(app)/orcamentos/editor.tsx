'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { Recado } from '@/components/form'
import { calcular, totalItem } from '@/lib/calculo'
import { brl, lerNumero, numero, paraCampo, paraCampoValor, STATUS_ORC } from '@/lib/formato'
import type { DadosOrcamento } from '@/lib/validacao'
import { buscarPrecos, salvarOrcamento } from './acoes'

type Cliente = { id: string; nome: string; telefone: string | null; endereco: string | null }
type Linha = { k: number; descricao: string; unidade: string; quantidade: string; valor: string }
type Cabeca = Omit<DadosOrcamento, 'itens' | 'bdi' | 'imposto'> & { bdi: string; imposto: string }

let chave = 0
const linha = (l: Partial<Linha> = {}): Linha => ({ descricao: '', unidade: 'un', quantidade: '1', valor: '', ...l, k: ++chave })
const vazia = (l: Linha) => !l.descricao.trim() && !(lerNumero(l.valor) ?? 1)
const UNIDADES = ['un', 'm²', 'm³', 'm', 'kg', 'h', 'dia', 'mês', 'vb', 'sc', 'cj', 'pt']

export function Editor({ id: idInicial, inicial, clientes }: { id: string | null; inicial: DadosOrcamento; clientes: Cliente[] }) {
  const router = useRouter()
  const [id, setId] = useState(idInicial)
  const [c, setC] = useState<Cabeca>({ ...inicial, bdi: paraCampo(inicial.bdi), imposto: paraCampo(inicial.imposto) })
  const [itens, setItens] = useState<Linha[]>(() => inicial.itens.length
    ? inicial.itens.map((i) => linha({ ...i, quantidade: paraCampo(i.quantidade), valor: paraCampoValor(i.valor_unitario) }))
    : [linha()])
  const [guardar, setGuardar] = useState(true)
  const [mudou, setMudou] = useState(false)
  const [estado, setEstado] = useState<{ erro?: string; ok?: string }>()
  const [salvando, iniciar] = useTransition()
  const banco = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!mudou) return
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [mudou])

  const tocar = () => { setMudou(true); setEstado(undefined) }
  const mudar = (p: Partial<Cabeca>) => { setC((a) => ({ ...a, ...p })); tocar() }
  const mudarItem = (k: number, p: Partial<Linha>) => { setItens((a) => a.map((l) => (l.k === k ? { ...l, ...p } : l))); tocar() }
  const mover = (i: number, d: number) => {
    setItens((a) => { const n = [...a]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n }); tocar()
  }

  const valores = itens.map((l) => ({ quantidade: lerNumero(l.quantidade) ?? 0, valor_unitario: lerNumero(l.valor) ?? 0 }))
  const t = calcular(valores, lerNumero(c.bdi) ?? 0, lerNumero(c.imposto) ?? 0)

  function salvar(ver: boolean) {
    const uteis = itens.filter((l) => !vazia(l))
    const ruim = uteis.find((l) => lerNumero(l.quantidade) == null || lerNumero(l.valor) == null)
    const bdi = lerNumero(c.bdi), imposto = lerNumero(c.imposto)
    if (ruim) return setEstado({ erro: `Confira a quantidade e o valor de "${ruim.descricao || 'item sem descrição'}".` })
    if (bdi == null || imposto == null) return setEstado({ erro: 'Confira os percentuais de BDI e imposto.' })
    const dados: DadosOrcamento = {
      ...c, bdi, imposto,
      itens: uteis.map((l) => ({ descricao: l.descricao, unidade: l.unidade, quantidade: lerNumero(l.quantidade)!, valor_unitario: lerNumero(l.valor)! })),
    }
    iniciar(async () => {
      try {
        const r = await salvarOrcamento(id, dados, guardar)
        if ('erro' in r) return setEstado(r)
        setMudou(false)
        setC((a) => ({ ...a, client_id: r.client_id }))
        if (ver) return router.push(`/orcamentos/${r.id}/ver`)
        if (!id) { setId(r.id); window.history.replaceState(null, '', `/orcamentos/${r.id}`) }
        setEstado({ ok: 'Orçamento salvo.' })
      } catch {
        setEstado({ erro: 'Sem conexão. O orçamento continua nesta tela, tente salvar de novo.' })
      }
    })
  }

  return (
    <form className="pb-28" onSubmit={(e) => { e.preventDefault(); salvar(false) }}>
      <h1 className="tit">{id ? 'Editar orçamento' : 'Novo orçamento'}</h1>

      <section className="cartao mt-5 grid gap-4 sm:grid-cols-6">
        <label className="sm:col-span-4"><span className="rotulo">Título</span>
          <input className="campo" value={c.titulo} maxLength={160} placeholder="Ex.: Reforma da cozinha" onChange={(e) => mudar({ titulo: e.target.value })} /></label>
        <label className="sm:col-span-1"><span className="rotulo">Data</span>
          <input className="campo" type="date" value={c.data} onChange={(e) => mudar({ data: e.target.value })} /></label>
        <label className="sm:col-span-1"><span className="rotulo">Situação</span>
          <select className="campo" value={c.status} onChange={(e) => mudar({ status: e.target.value as Cabeca['status'] })}>
            {Object.entries(STATUS_ORC).map(([v, s]) => <option key={v} value={v}>{s.nome}</option>)}
          </select></label>
        {clientes.length > 0 && (
          <label className="sm:col-span-6"><span className="rotulo">Cliente cadastrado</span>
            <select className="campo" value={c.client_id ?? ''} onChange={(e) => {
              const x = clientes.find((y) => y.id === e.target.value)
              mudar(x ? { client_id: x.id, cliente: x.nome, telefone: x.telefone ?? '', endereco: x.endereco ?? '' } : { client_id: null })
            }}>
              <option value="">Nenhum, vou digitar os dados</option>
              {clientes.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select></label>
        )}
        <label className="sm:col-span-3"><span className="rotulo">Cliente</span>
          <input className="campo" value={c.cliente} maxLength={120} onChange={(e) => mudar({ cliente: e.target.value })} /></label>
        <label className="sm:col-span-3"><span className="rotulo">Telefone</span>
          <input className="campo" type="tel" value={c.telefone} maxLength={30} onChange={(e) => mudar({ telefone: e.target.value })} /></label>
        <label className="sm:col-span-6"><span className="rotulo">Endereço da obra</span>
          <input className="campo" value={c.endereco} maxLength={300} onChange={(e) => mudar({ endereco: e.target.value })} /></label>
        {!c.client_id && c.cliente.trim() && (
          <label className="flex min-h-11 items-center gap-3 sm:col-span-6">
            <input type="checkbox" className="size-6 accent-laranja" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} />
            Guardar este cliente no meu cadastro</label>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-xl font-bold">Itens</h2>
        <datalist id="unidades">{UNIDADES.map((u) => <option key={u} value={u} />)}</datalist>
        <ol className="mt-3 space-y-3 lg:space-y-0 lg:divide-y lg:divide-marinho/10 lg:rounded-xl lg:border lg:border-marinho/10 lg:bg-white">
          {itens.map((l, i) => {
            const quant = lerNumero(l.quantidade), val = lerNumero(l.valor)
            const pequeno = 'rotulo lg:sr-only'
            return (
              <li key={l.k} className="grid grid-cols-6 gap-3 rounded-xl border border-marinho/10 bg-white p-4 lg:grid-cols-[1fr_5.5rem_6.5rem_8rem_8.5rem_auto] lg:items-center lg:rounded-none lg:border-0 lg:px-4 lg:py-3">
                <label className="col-span-6 lg:col-span-1"><span className={pequeno}>Descrição do item {i + 1}</span>
                  <input className="campo" value={l.descricao} maxLength={500} placeholder="Descrição do serviço ou material" onChange={(e) => mudarItem(l.k, { descricao: e.target.value })} /></label>
                <label className="col-span-2 lg:col-span-1"><span className={pequeno}>Unidade</span>
                  <input className="campo" list="unidades" value={l.unidade} maxLength={12} onChange={(e) => mudarItem(l.k, { unidade: e.target.value })} /></label>
                <label className="col-span-2 lg:col-span-1"><span className={pequeno}>Quantidade</span>
                  <input className="campo num text-right" inputMode="decimal" aria-invalid={quant == null} value={l.quantidade} onFocus={(e) => e.target.select()} onChange={(e) => mudarItem(l.k, { quantidade: e.target.value })} /></label>
                <label className="col-span-2 lg:col-span-1"><span className={pequeno}>Valor unit.</span>
                  <input className="campo num text-right" inputMode="decimal" placeholder="0,00" aria-invalid={val == null} value={l.valor} onFocus={(e) => e.target.select()} onChange={(e) => mudarItem(l.k, { valor: e.target.value })} /></label>
                <p className="num col-span-3 self-center font-bold lg:col-span-1 lg:text-right">
                  {quant == null || val == null ? <span className="text-alerta">Valor inválido</span> : brl(totalItem({ quantidade: quant, valor_unitario: val }))}</p>
                <div className="col-span-3 flex justify-end lg:col-span-1">
                  <BotaoIcone nome={`Subir item ${i + 1}`} disabled={i === 0} onClick={() => mover(i, -1)}>↑</BotaoIcone>
                  <BotaoIcone nome={`Descer item ${i + 1}`} disabled={i === itens.length - 1} onClick={() => mover(i, 1)}>↓</BotaoIcone>
                  <BotaoIcone nome={`Remover item ${i + 1}`} onClick={() => { setItens((a) => a.filter((x) => x.k !== l.k)); tocar() }}>×</BotaoIcone>
                </div>
              </li>
            )
          })}
        </ol>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" className="btn-s flex-1 sm:flex-none" onClick={() => { setItens((a) => [...a, linha()]); tocar() }}>Adicionar item</button>
          <button type="button" className="btn-s flex-1 sm:flex-none" onClick={() => banco.current?.showModal()}>Usar banco de preços</button>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="cartao grid grid-cols-2 content-start gap-4">
          <label><span className="rotulo">BDI (%)</span>
            <input className="campo num" inputMode="decimal" placeholder="0" value={c.bdi} onChange={(e) => mudar({ bdi: e.target.value })} /></label>
          <label><span className="rotulo">Imposto (%)</span>
            <input className="campo num" inputMode="decimal" placeholder="0" value={c.imposto} onChange={(e) => mudar({ imposto: e.target.value })} /></label>
          <label className="col-span-2"><span className="rotulo">Observações</span>
            <textarea className="campo" rows={4} maxLength={4000} value={c.observacoes} placeholder="Prazo, validade, condições de pagamento" onChange={(e) => mudar({ observacoes: e.target.value })} /></label>
        </div>
        <Totais t={t} bdi={lerNumero(c.bdi) ?? 0} imposto={lerNumero(c.imposto) ?? 0} />
      </section>
      <div className="mt-5"><Recado estado={estado} /></div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-marinho/15 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p className="leading-tight"><span className="block text-sm text-marinho/70">Total</span><strong className="num text-lg sm:text-2xl">{brl(t.total)}</strong></p>
          <div className="flex gap-2">
            <button type="button" className="btn-s px-4" disabled={salvando} onClick={() => salvar(true)}>Visualizar</button>
            <button className="btn-p px-4 sm:px-8" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
          </div>
        </div>
      </div>
      <BancoPrecos ref={banco} usar={(p) => {
        setItens((a) => [...a.filter((l) => !vazia(l)), linha({ descricao: p.descricao, unidade: p.unidade, valor: paraCampoValor(p.preco) })]); tocar()
      }} />
    </form>
  )
}

function BotaoIcone({ nome, children, ...p }: { nome: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={nome} title={nome} className="grid size-11 place-items-center rounded-lg text-xl text-marinho/70 hover:bg-gelo hover:text-marinho" {...p}>{children}</button>
}

export function Totais({ t, bdi, imposto }: { t: ReturnType<typeof calcular>; bdi: number; imposto: number }) {
  return (
    <dl className="num grid grid-cols-[1fr_auto] content-start gap-x-4 gap-y-2 rounded-xl bg-marinho p-5 text-white">
      <dt>Subtotal</dt><dd className="text-right">{brl(t.subtotal)}</dd>
      <dt>BDI ({numero(bdi)}%)</dt><dd className="text-right">{brl(t.valorBdi)}</dd>
      <dt>Imposto ({numero(imposto)}%)</dt><dd className="text-right">{brl(t.valorImposto)}</dd>
      <dt className="mt-3 border-t border-white/25 pt-3 text-lg font-bold">Total</dt>
      <dd className="mt-3 border-t border-white/25 pt-3 text-right text-2xl font-extrabold">{brl(t.total)}</dd>
    </dl>
  )
}

type Preco = Awaited<ReturnType<typeof buscarPrecos>>[number]
function BancoPrecos({ ref, usar }: { ref: React.RefObject<HTMLDialogElement | null>; usar: (p: Preco) => void }) {
  const [q, setQ] = useState('')
  const [lista, setLista] = useState<Preco[] | null>(null)
  const [usados, setUsados] = useState(0)
  useEffect(() => {
    let vale = true
    const h = setTimeout(() => { buscarPrecos(q).then((r) => vale && setLista(r), () => vale && setLista([])) }, 250)
    return () => { vale = false; clearTimeout(h) }
  }, [q])
  return (
    <dialog ref={ref} aria-label="Banco de preços" onClose={() => setUsados(0)}
      className="m-auto max-h-[85dvh] w-[min(40rem,calc(100vw-2rem))] rounded-xl p-0 text-marinho backdrop:bg-marinho/60">
      <div className="sticky top-0 border-b border-marinho/10 bg-white p-4">
        <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">Banco de preços</h2>
          <button type="button" className="btn-s btn-sm" onClick={() => ref.current?.close()}>{usados ? 'Pronto' : 'Fechar'}</button></div>
        <input className="campo mt-3" type="search" placeholder="Buscar item" aria-label="Buscar item" value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} />
        {usados > 0 && <p role="status" className="mt-2 font-medium text-verde-escuro">{usados === 1 ? '1 item adicionado' : `${usados} itens adicionados`}</p>}
      </div>
      <ul className="divide-y divide-marinho/10">
        {lista?.map((p) => (
          <li key={p.id}><button type="button" className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2 text-left hover:bg-gelo"
            onClick={() => { usar(p); setUsados((n) => n + 1) }}>
            <span>{p.descricao}</span><span className="num whitespace-nowrap font-semibold">{brl(p.preco)} / {p.unidade}</span></button></li>
        ))}
      </ul>
      {lista?.length === 0 && <p className="p-6 text-center text-marinho/70">{q ? 'Nada encontrado.' : 'Seu banco de preços está vazio. Cadastre itens no menu Preços.'}</p>}
    </dialog>
  )
}
