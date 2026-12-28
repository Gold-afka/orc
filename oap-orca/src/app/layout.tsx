import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import { SITE } from '@/lib/site'
import './globals.css'

const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'OAP Orça: orçamento de obra rápido, bonito e profissional', template: '%s | OAP Orça' },
  description: 'Monte orçamentos de obra com BDI e impostos, salve na nuvem e mande o PDF para o cliente. Teste por 7 dias grátis.',
  openGraph: { siteName: 'OAP Orça', locale: 'pt_BR', type: 'website' },
}
export const viewport: Viewport = { themeColor: '#0B2545' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR" className={archivo.variable}><body>{children}</body></html>
}
