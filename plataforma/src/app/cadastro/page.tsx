import Link from 'next/link'
import { Caixa } from '@/components/caixa'
import { Campo, Formulario, Selecao } from '@/components/form'
import { TIPOS } from '@/lib/formato'
import { cadastrar } from '../acoes'

export const metadata = { title: 'Criar conta' }

export default function Cadastro() {
  return (
    <Caixa titulo="Comece seus 15 dias grátis" texto="Acesso completo, sem cartão e sem cobrança automática. Depois da degustação, você ou sua empresa compra um plano para continuar usando."
      rodape={<>Já tem conta? <Link className="font-semibold underline" href="/login">Entrar</Link></>}>
      <Formulario acao={cadastrar} botao="Criar minha conta">
        <Campo rotulo="Nome completo" name="nome" autoComplete="name" required maxLength={120} />
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
        <Campo rotulo="WhatsApp" name="telefone" type="tel" autoComplete="tel-national" placeholder="(11) 91234-5678" required />
        <Campo rotulo="Senha" name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={72} required dica="Pelo menos 8 caracteres." />
        <Selecao rotulo="Você é" name="tipo" vazio="Escolha" opcoes={TIPOS} required />
        <label className="flex items-start gap-3">
          <input type="checkbox" name="aceite" required className="mt-0.5 size-6 shrink-0 accent-laranja" />
          <span>Li e aceito os <Link className="underline" href="/termos" target="_blank">Termos de Uso</Link> e a <Link className="underline" href="/privacidade" target="_blank">Política de Privacidade</Link>.</span>
        </label>
      </Formulario>
    </Caixa>
  )
}
