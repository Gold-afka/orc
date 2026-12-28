import { hoje } from '@/lib/formato'
import { exigirAcesso } from '@/lib/sessao'
import { listarClientes } from '../dados'
import { Editor } from '../editor'

export const metadata = { title: 'Novo orçamento' }

export default async function Novo({ searchParams }: PageProps<'/orcamentos/novo'>) {
  const { cliente } = await searchParams
  const { supabase } = await exigirAcesso()
  const clientes = await listarClientes(supabase)
  const x = clientes.find((c) => c.id === cliente)
  return <Editor id={null} clientes={clientes} inicial={{
    titulo: '', data: hoje(), status: 'rascunho', bdi: 0, imposto: 0, observacoes: '', itens: [],
    client_id: x?.id ?? null, cliente: x?.nome ?? '', telefone: x?.telefone ?? '', endereco: x?.endereco ?? '',
  }} />
}
