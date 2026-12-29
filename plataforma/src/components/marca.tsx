import Link from 'next/link'
import { LOGO_URL } from '@/lib/site'

/** Logo com link. Em fundo escuro (clara) usa só o nome, porque o logo é azul-escuro. */
export function Marca({ clara = false, href = '/' }: { clara?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center text-2xl font-extrabold tracking-tight" aria-label="ConstruOrça">
      {clara ? <span className="text-white">Constru<span className="text-laranja">Orça</span></span>
        : <img src={LOGO_URL} alt="" width={182} height={36} className="h-8 w-auto sm:h-9" />}
    </Link>
  )
}
