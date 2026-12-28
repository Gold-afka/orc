import { Caixa } from '@/components/caixa'
import { Campo, Formulario } from '@/components/form'
import { exigirLogin } from '@/lib/sessao'
import { trocarSenha } from '../acoes'

export const metadata = { title: 'Nova senha' }

export default async function NovaSenha() {
  await exigirLogin()
  return (
    <Caixa titulo="Criar nova senha">
      <Formulario acao={trocarSenha} botao="Salvar nova senha">
        <Campo rotulo="Nova senha" name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={72} required dica="Pelo menos 8 caracteres." />
        <Campo rotulo="Repita a nova senha" name="senha2" type="password" autoComplete="new-password" required />
      </Formulario>
    </Caixa>
  )
}
