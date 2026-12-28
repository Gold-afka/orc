import { lerPorLink } from '@/app/(app)/orcamentos/dados'
import { respostaPdf } from '@/lib/pdf'
import { supabaseServico } from '@/lib/supabase/server'

/** PDF público: só abre com o código secreto criado pelo dono do orçamento. */
export async function GET(_: Request, { params }: RouteContext<'/p/[token]'>) {
  return respostaPdf(await lerPorLink(supabaseServico(), (await params).token))
}
