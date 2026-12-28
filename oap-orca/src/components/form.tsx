'use client'
import { createContext, useActionState, useContext, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import type { Estado } from '@/lib/validacao'

export function Enviar({ children, className = 'btn-p w-full', confirmar }: { children: ReactNode; className?: string; confirmar?: string }) {
  const { pending } = useFormStatus()
  return (
    <button className={className} disabled={pending} onClick={(e) => { if (confirmar && !window.confirm(confirmar)) e.preventDefault() }}>
      {pending ? 'Aguarde…' : children}
    </button>
  )
}

export function Recado({ estado }: { estado: Estado }) {
  if (!estado?.erro && !estado?.ok) return null
  return (
    <p role={estado.erro ? 'alert' : 'status'}
      className={`rounded-lg px-3 py-2.5 font-medium ${estado.erro ? 'bg-alerta/10 text-alerta' : 'bg-verde/15 text-verde-escuro'}`}>
      {estado.erro ?? estado.ok}
    </p>
  )
}

const Digitado = createContext<Record<string, string>>({})

/** Formulário ligado a uma ação do servidor. Mostra o erro e devolve aos campos o que foi digitado. */
export function Formulario({ acao, children, botao, className = 'space-y-4', classeBotao, confirmar }: {
  acao: (e: Estado, f: FormData) => Promise<Estado>
  children?: ReactNode; botao: string; className?: string; classeBotao?: string; confirmar?: string
}) {
  const [estado, enviar] = useActionState(acao, undefined)
  return (
    <form action={enviar} className={className}>
      <Digitado value={estado?.campos ?? {}}>{children}</Digitado>
      <Recado estado={estado} />
      <Enviar className={classeBotao} confirmar={confirmar}>{botao}</Enviar>
    </form>
  )
}

export function Campo({ rotulo, dica, defaultValue, ...p }: { rotulo: string; dica?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const antes = useContext(Digitado)[p.name ?? '']
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      <input className="campo" defaultValue={antes ?? defaultValue} {...p} />
      {dica && <span className="mt-1 block text-sm text-marinho/70">{dica}</span>}
    </label>
  )
}

export function Selecao({ rotulo, opcoes, vazio, defaultValue, ...p }: {
  rotulo: string; opcoes: Record<string, string>; vazio?: string
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const antes = useContext(Digitado)[p.name ?? ''] ?? defaultValue ?? ''
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      <select key={String(antes)} className="campo" defaultValue={antes} {...p}>
        {vazio && <option value="" disabled>{vazio}</option>}
        {Object.entries(opcoes).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
      </select>
    </label>
  )
}
