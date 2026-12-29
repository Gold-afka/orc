import Link from 'next/link'

export const metadata = { title: 'Acesso negado' }

export default function Proibido() {
  return (
    <div className="mx-auto max-w-md px-5 py-16 text-center">
      <h1 className="tit">Acesso negado</h1>
      <p className="mt-2">Esta área é só para administradores.</p>
      <Link className="btn-p mt-6" href="/painel">Voltar ao início</Link>
    </div>
  )
}
