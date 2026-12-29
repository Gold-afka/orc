'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Menu({ links }: { links: [string, string][] }) {
  const atual = usePathname()
  return (
    <nav aria-label="Menu" className="sticky top-0 z-10 overflow-x-auto border-b border-marinho/10 bg-white px-2 sm:px-4 print:hidden">
      <ul className="mx-auto flex max-w-6xl">
        {links.map(([href, nome]) => {
          const ativo = atual === href || atual.startsWith(href + '/')
          return (
            <li key={href}>
              <Link href={href} aria-current={ativo ? 'page' : undefined}
                className={`flex min-h-12 items-center whitespace-nowrap border-b-3 px-2 text-sm font-semibold sm:px-3 sm:text-base ${ativo ? 'border-laranja' : 'border-transparent text-marinho/70 hover:text-marinho'}`}>{nome}</Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
