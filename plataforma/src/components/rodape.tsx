import Link from 'next/link'
import { CONTATO_EMAIL, CONTATO_WHATSAPP } from '@/lib/site'
import { whatsapp } from '@/lib/formato'
import { Marca } from './marca'

export function Rodape() {
  const link = 'inline-flex min-h-11 items-center underline-offset-4 hover:underline'
  return (
    <footer id="contato" className="bg-marinho px-5 py-10 text-white/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-4">
        <Marca clara />
        <nav className="flex flex-wrap gap-x-7" aria-label="Rodapé">
          {CONTATO_WHATSAPP && <a className={link} href={whatsapp(CONTATO_WHATSAPP, 'Olá! Quero saber mais sobre o ConstruOrça.')}>WhatsApp</a>}
          {CONTATO_EMAIL && <a className={link} href={`mailto:${CONTATO_EMAIL}`}>Contato</a>}
          <Link className={link} href="/termos">Termos de Uso</Link>
          <Link className={link} href="/privacidade">Política de Privacidade</Link>
        </nav>
      </div>
    </footer>
  )
}
