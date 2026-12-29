import type { Metadata, Viewport } from 'next'
import { SITE } from '@/lib/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'ConstruOrça: orçamento de obra rápido, bonito e profissional', template: '%s | ConstruOrça' },
  description: 'Orçamentos de obra com SINAPI, BDI e impostos, salvos na nuvem e com PDF para o cliente. Teste por 30 dias grátis.',
  openGraph: { siteName: 'ConstruOrça', locale: 'pt_BR', type: 'website' },
}
export const viewport: Viewport = { themeColor: '#0B2545' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>
}
