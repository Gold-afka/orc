import { Marca } from './marca'
import { Rodape } from './rodape'

export function TextoLegal({ titulo, secoes }: { titulo: string; secoes: [string, string][] }) {
  return (
    <>
      <header className="border-b border-marinho/10 bg-white px-5 py-4"><div className="mx-auto max-w-3xl"><Marca /></div></header>
      <main className="mx-auto max-w-3xl px-5 py-10">
        <h1 className="tit">{titulo}</h1>
        <p className="mt-2 text-marinho/70">Atualizado em 28/12/2026</p>
        {secoes.map(([t, p]) => (
          <section key={t} className="mt-8"><h2 className="text-lg font-bold">{t}</h2><p className="mt-2 max-w-[68ch] leading-relaxed">{p}</p></section>
        ))}
      </main>
      <Rodape />
    </>
  )
}
