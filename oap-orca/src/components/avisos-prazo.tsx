import Link from 'next/link'
import type { Situacao } from '@/lib/sessao'

/** Faixa mostrada quando faltam 5 dias ou menos, ou quando há fatura em atraso. */
export function AvisoPrazo({ eu }: { eu: Situacao }) {
  if (eu.admin || !eu.acesso || eu.dias == null || (eu.dias > 5 && eu.situacao !== 'overdue')) return null
  const quando = eu.dias <= 0 ? 'hoje' : eu.dias === 1 ? 'amanhã' : `em ${eu.dias} dias`
  return (
    <p className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-laranja/15 px-4 py-3 font-medium">
      {eu.situacao === 'overdue' ? 'Há uma fatura em atraso.' : `${eu.situacao === 'trial' ? 'Seu teste' : 'Seu acesso'} termina ${quando}.`}
      <Link href="/assinatura" className="btn-p btn-sm">{eu.situacao === 'trial' ? 'Assinar agora' : 'Ver assinatura'}</Link>
    </p>
  )
}
