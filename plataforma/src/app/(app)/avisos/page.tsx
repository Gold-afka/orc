import { revalidatePath } from 'next/cache'
import { Enviar } from '@/components/form'
import { Vazio } from '@/components/lista'
import { data } from '@/lib/formato'
import { exigirLogin } from '@/lib/sessao'

export const metadata = { title: 'Avisos' }

async function marcarLidos() {
  'use server'
  const { supabase, id } = await exigirLogin()
  await supabase.from('notifications').update({ lido: true }).eq('user_id', id).eq('lido', false)
  revalidatePath('/', 'layout')
}

export default async function Avisos() {
  const { supabase, eu } = await exigirLogin()
  const { data: lista, error } = await supabase.from('notifications').select('*').order('criado_em', { ascending: false }).limit(50)
  if (error) throw error
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="tit">Avisos</h1>
        {eu.avisos > 0 && <form action={marcarLidos}><Enviar className="btn-s btn-sm">Marcar como lidos</Enviar></form>}</div>
      {lista.length === 0 ? <Vazio>Nenhum aviso por enquanto.</Vazio> : (
        <ul className="mt-5 space-y-3">{lista.map((n) => (
          <li key={n.id} className="cartao">
            <p className="flex justify-between gap-4"><strong>{n.titulo}{!n.lido && <span className="selo ml-2 bg-laranja">Novo</span>}</strong><span className="num text-sm text-marinho/70">{data(n.criado_em)}</span></p>
            <p className="mt-1">{n.mensagem}</p>
          </li>))}
        </ul>
      )}
    </>
  )
}
