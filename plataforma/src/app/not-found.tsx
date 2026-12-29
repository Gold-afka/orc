import Link from 'next/link'
export default function NaoEncontrado() {
  return (
    <div className="mx-auto max-w-md px-5 py-16 text-center">
      <h1 className="tit">Não encontramos esta página</h1>
      <p className="mt-2">O endereço pode ter mudado, ou o link foi desativado por quem criou.</p>
      <Link className="btn-p mt-6" href="/">Ir para o início</Link>
    </div>
  )
}
