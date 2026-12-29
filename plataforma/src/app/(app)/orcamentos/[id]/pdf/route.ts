import { respostaPdf } from '@/lib/pdf'
import { exigirAcesso } from '@/lib/sessao'
import { lerOrcamento } from '../../dados'

export async function GET(_: Request, { params }: RouteContext<'/orcamentos/[id]/pdf'>) {
  const { supabase } = await exigirAcesso()
  return respostaPdf(await lerOrcamento(supabase, (await params).id))
}
