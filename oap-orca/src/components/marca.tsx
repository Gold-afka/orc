import Link from 'next/link'

export function Marca({ clara = false, href = '/' }: { clara?: boolean; href?: string }) {
  return (
    <Link href={href} className={`flex items-center gap-2.5 text-lg font-extrabold tracking-tight ${clara ? 'text-white' : 'text-marinho'}`}>
      <svg viewBox="0 0 32 32" className="size-9" aria-hidden="true">
        <path d="M5 2h15l7 7v21H5z" fill={clara ? '#fff' : '#0B2545'} />
        <path d="M20 2v7h7z" fill="#F77F00" />
        <g fill={clara ? '#0B2545' : '#fff'}>
          <rect x="9" y="13" width="4" height="4" /><rect x="14.5" y="13" width="4" height="4" />
          <rect x="9" y="19" width="4" height="4" /><rect x="14.5" y="19" width="4" height="4" />
        </g>
        <rect x="20" y="13" width="4" height="10" fill="#F77F00" />
      </svg>
      <span>OAP <span className="font-medium">Orça</span></span>
    </Link>
  )
}
