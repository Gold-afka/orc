import Link from 'next/link'
import { Caixa } from '@/components/caixa'

export const metadata = { title: 'Confirme seu e-mail' }

export default function ConfirmeEmail() {
  return (
    <Caixa titulo="Confirme seu e-mail" texto="Enviamos um link para o e-mail informado. Abra o link para liberar seu acesso. Os 30 dias de teste só começam a contar depois disso."
      rodape={<Link className="underline" href="/login">Já confirmei, quero entrar</Link>}>
      <p className="text-marinho/80">Não chegou? Veja a caixa de spam. Se você já tinha conta com esse e-mail, <Link className="underline" href="/recuperar">recupere sua senha</Link>.</p>
    </Caixa>
  )
}
