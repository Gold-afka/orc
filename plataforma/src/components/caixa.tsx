import { Marca } from './marca'

/** Moldura das telas de entrada: cadastro, login e senha. */
export function Caixa({ titulo, texto, children, rodape }: { titulo: string; texto?: string; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-marinho px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-xl bg-white p-6 sm:p-8">
          <Marca />
          <h1 className="mt-5 text-2xl font-bold tracking-tight">{titulo}</h1>
          {texto && <p className="mt-2 text-marinho/80">{texto}</p>}
          {children && <div className="mt-6">{children}</div>}
        </div>
        {rodape && <div className="mt-5 text-center text-white/90">{rodape}</div>}
      </div>
    </main>
  )
}
