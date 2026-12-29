import { exigirAcesso } from '@/lib/sessao'
import { Aplicativo } from './aplicativo'

export const metadata = { title: 'ConstruOrça completo' }

export default async function ConstruOrca() {
  const { id, eu } = await exigirAcesso()
  return <Aplicativo conta={id} nome={eu.nome} />
}
