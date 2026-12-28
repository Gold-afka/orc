import Link from 'next/link'
import { Marca } from '@/components/marca'
import { Menu } from '@/components/menu'
import { exigirLogin } from '@/lib/sessao'
import { sair } from '../acoes'

export const metadata = { robots: { index: false } }

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const { eu } = await exigirLogin()
  const links: [string, string][] = [
    ['/painel', 'Início'], ['/orcamentos', 'Orçamentos'], ['/clientes', 'Clientes'], ['/precos', 'Preços'],
    ['/assinatura', 'Assinatura'], ...(eu.admin ? [['/admin', 'Admin'] as [string, string]] : []),
  ]
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-marinho px-4 text-white print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3">
          <Marca clara href="/painel" />
          <div className="flex items-center">
            <Link href="/avisos" className="inline-flex min-h-11 items-center gap-1.5 px-2.5 hover:underline">
              Avisos{eu.avisos > 0 && <span className="rounded-md bg-laranja px-1.5 text-sm font-bold text-marinho">{eu.avisos}</span>}
            </Link>
            <Link href="/conta" className="inline-flex min-h-11 items-center px-2.5 hover:underline">Conta</Link>
            <form action={sair}><button className="min-h-11 px-2.5 hover:underline">Sair</button></form>
          </div>
        </div>
      </header>
      <Menu links={links} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>
    </div>
  )
}
