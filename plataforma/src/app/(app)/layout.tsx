import Link from 'next/link'
import { Marca } from '@/components/marca'
import { AvisoPrazo } from '@/components/avisos-prazo'
import { Menu } from '@/components/menu'
import { exigirLogin } from '@/lib/sessao'
import { sair } from '../acoes'

export const metadata = { robots: { index: false } }

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const { eu } = await exigirLogin()
  const links: [string, string][] = [
    ['/painel', 'Início'], ['/construorca', 'ConstruOrça'], ['/orcamentos', 'Orçamentos'], ['/clientes', 'Clientes'], ['/precos', 'Preços'], ['/treinamento', 'Treinamento'],
    ['/minha-assinatura', 'Assinatura'], ...(eu.admin ? [['/admin', 'Admin'] as [string, string]] : []),
  ]
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-marinho/10 bg-white px-4 print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3">
          <Marca href="/painel" />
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8"><AvisoPrazo eu={eu} />{children}</main>
    </div>
  )
}
