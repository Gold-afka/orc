'use client'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import type { Situacao } from '@/lib/sessao'

/** Faixa mostrada quando faltam 5 dias ou menos, ou quando o acesso está bloqueado. */
export function AvisoPrazo({ eu }: { eu: Situacao }) {
  const noPagamento = usePathname() === '/minha-assinatura' // a própria tela já explica
  if (eu.admin || noPagamento) return null
  if (!eu.acesso) return (
    <p role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-alerta bg-white px-4 py-3 font-medium">
      {eu.situacao === 'suspended' ? 'Sua conta está suspensa.' : 'Seu acesso está bloqueado. Você pode consultar, mas não criar, editar nem gerar PDF.'}
      <Link href="/minha-assinatura" className="btn-p btn-sm">{eu.situacao === 'suspended' ? 'Ver conta' : eu.plano ? 'Renovar' : 'Comprar um plano'}</Link>
    </p>
  )
  if (eu.dias == null || eu.dias > 5) return null
  const quando = eu.dias <= 0 ? 'hoje' : eu.dias === 1 ? 'amanhã' : `em ${eu.dias} dias`
  return (
    <p className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-laranja/15 px-4 py-3 font-medium">
      {`${eu.situacao === 'trial' ? 'Sua degustação' : 'Seu acesso'} termina ${quando}.`}
      <Link href="/minha-assinatura" className="btn-p btn-sm">{eu.situacao === 'trial' ? 'Comprar um plano' : 'Ver assinatura'}</Link>
    </p>
  )
}
