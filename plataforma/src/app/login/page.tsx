import Link from 'next/link'
import { Caixa } from '@/components/caixa'
import { Campo, Formulario, Recado } from '@/components/form'
import { entrar } from '../acoes'

export const metadata = { title: 'Entrar' }

export default async function Login({ searchParams }: PageProps<'/login'>) {
  const { voltar, link } = await searchParams
  return (
    <Caixa titulo="Entrar"
      rodape={<>Ainda não tem conta? <Link className="font-semibold underline" href="/cadastro">Testar 30 dias grátis</Link></>}>
      {link && <div className="mb-4"><Recado estado={{ erro: 'Este link expirou ou já foi usado. Se já confirmou o e-mail, é só entrar.' }} /></div>}
      <Formulario acao={entrar} botao="Entrar">
        <input type="hidden" name="voltar" value={typeof voltar === 'string' ? voltar : ''} />
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
        <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      </Formulario>
      <Link className="mt-3 flex min-h-11 items-center justify-center underline" href="/recuperar">Esqueci minha senha</Link>
    </Caixa>
  )
}
