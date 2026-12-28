import Link from 'next/link'
import { Caixa } from '@/components/caixa'
import { Campo, Formulario } from '@/components/form'
import { recuperar } from '../acoes'

export const metadata = { title: 'Recuperar senha' }

export default function Recuperar() {
  return (
    <Caixa titulo="Recuperar senha" texto="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha."
      rodape={<Link className="underline" href="/login">Voltar para o login</Link>}>
      <Formulario acao={recuperar} botao="Enviar link">
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      </Formulario>
    </Caixa>
  )
}
