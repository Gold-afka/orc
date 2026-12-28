'use client'
export default function Erro({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-5 py-16 text-center">
      <h1 className="tit">Algo deu errado</h1>
      <p className="mt-2">Não foi possível carregar esta tela. Seus dados salvos não foram afetados.</p>
      <button className="btn-p mt-6" onClick={reset}>Tentar de novo</button>
    </div>
  )
}
