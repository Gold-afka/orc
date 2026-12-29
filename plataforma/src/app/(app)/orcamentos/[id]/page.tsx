import { exigirAcesso } from '@/lib/sessao'
import { lerOrcamento, listarClientes } from '../dados'
import { Editor } from '../editor'

export const metadata = { title: 'Editar orçamento' }

export default async function Editar({ params }: PageProps<'/orcamentos/[id]'>) {
  const { id } = await params
  const { supabase } = await exigirAcesso()
  const [o, clientes] = await Promise.all([lerOrcamento(supabase, id), listarClientes(supabase)])
  return <Editor key={o.id} id={o.id} clientes={clientes} inicial={{
    titulo: o.titulo, data: o.data, status: o.status, bdi: Number(o.bdi), imposto: Number(o.imposto),
    client_id: o.client_id, cliente: o.cliente ?? '', telefone: o.telefone ?? '', endereco: o.endereco ?? '', observacoes: o.observacoes ?? '',
    itens: o.itens.map((i) => ({ ...i, quantidade: Number(i.quantidade), valor_unitario: Number(i.valor_unitario) })),
  }} />
}
