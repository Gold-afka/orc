import Link from 'next/link'

export const POR_PAGINA = 50

/** Página pedida na URL, começando em 0, e a faixa de linhas correspondente. */
export function pagina(p: string | string[] | undefined) {
  const n = Math.min(Math.max(Math.trunc(Number(p)) || 1, 1), 10_000) - 1
  return { n, de: n * POR_PAGINA, ate: (n + 1) * POR_PAGINA - 1 }
}

export function Paginas({ n, total, base, busca }: { n: number; total: number; base: string; busca: Record<string, string> }) {
  const ultima = Math.ceil(total / POR_PAGINA) - 1
  if (ultima < 1) return null
  const url = (i: number) => `${base}?${new URLSearchParams({ ...busca, p: String(i + 1) })}`
  return (
    <nav className="mt-5 flex items-center justify-center gap-4" aria-label="Páginas">
      {n > 0 && <Link className="btn-s btn-sm" href={url(n - 1)}>Anterior</Link>}
      <span>Página {n + 1} de {ultima + 1}</span>
      {n < ultima && <Link className="btn-s btn-sm" href={url(n + 1)}>Próxima</Link>}
    </nav>
  )
}

export function Busca({ valor, placeholder, children }: { valor: string; placeholder: string; children?: React.ReactNode }) {
  return (
    <form className="mt-5 flex gap-2" role="search">
      {children}
      <input className="campo" type="search" name="q" defaultValue={valor} placeholder={placeholder} aria-label={placeholder} />
      <button className="btn-s">Buscar</button>
    </form>
  )
}

export function Vazio({ children }: { children: React.ReactNode }) {
  return <div className="mt-5 rounded-xl border border-dashed border-marinho/25 px-5 py-10 text-center text-marinho/80">{children}</div>
}
