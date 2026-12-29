import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import { CampoLogo } from '@/components/campo-logo'
import { Campo, Formulario, Selecao } from '@/components/form'
import { TIPOS } from '@/lib/formato'
import { exigirLogin } from '@/lib/sessao'
import { digitado, erroZod, perfil, type Estado } from '@/lib/validacao'

export const metadata = { title: 'Minha conta' }

async function salvar(_: Estado, form: FormData): Promise<Estado> {
  'use server'
  const { logo: _logo, ...campos } = digitado(form)
  const r = perfil.safeParse(Object.fromEntries(form))
  if (!r.success) return { erro: erroZod(r.error), campos }
  const { supabase, id } = await exigirLogin()
  const { error } = await supabase.from('profiles').update({ ...r.data, empresa: r.data.empresa || null, registro: r.data.registro || null, logo: r.data.logo || null }).eq('id', id)
  if (error) return { erro: 'Não foi possível salvar.', campos }
  revalidatePath('/', 'layout')
  return { ok: 'Dados salvos.', campos }
}

export default async function Conta() {
  const { supabase, id, eu } = await exigirLogin()
  const { data: u, error } = await supabase.from('profiles').select('nome, telefone, tipo, empresa, registro, logo').eq('id', id).single()
  if (error) throw error
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="tit">Minha conta</h1>
      <p className="mt-1 text-marinho/80">Estes dados aparecem no topo dos seus PDFs.</p>
      <div className="cartao mt-5">
        <Formulario acao={salvar} botao="Salvar" className="grid gap-4 sm:grid-cols-2" classeBotao="btn-p sm:justify-self-start">
          <Campo rotulo="Nome completo" name="nome" required maxLength={120} defaultValue={u.nome} />
          <Campo rotulo="WhatsApp" name="telefone" type="tel" required defaultValue={u.telefone ?? ''} />
          <Campo rotulo="Empresa (opcional)" name="empresa" maxLength={120} defaultValue={u.empresa ?? ''} />
          <Campo rotulo="Registro (opcional)" name="registro" maxLength={40} placeholder="CREA, CAU ou CFT" defaultValue={u.registro ?? ''} />
          <Selecao rotulo="Você é" name="tipo" opcoes={TIPOS} defaultValue={u.tipo} />
          <CampoLogo inicial={u.logo ?? ''} />
        </Formulario>
      </div>
      <div className="cartao mt-5 flex flex-wrap items-center justify-between gap-3">
        <p><span className="block text-marinho/70">E-mail de acesso</span><strong className="break-all">{eu.email}</strong></p>
        <Link href="/nova-senha" className="btn-s">Trocar senha</Link>
      </div>
    </div>
  )
}
