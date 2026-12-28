'use client'
import { useState } from 'react'

export function Copiar({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" className="btn-s" onClick={async () => {
      try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 2000) } catch { window.prompt('Copie o link:', texto) }
    }}>{ok ? 'Link copiado' : 'Copiar link'}</button>
  )
}
