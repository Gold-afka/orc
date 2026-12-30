'use client'
import { useState } from 'react'

/** Mostra só a capa; o player do YouTube carrega quando a pessoa toca, para a página abrir rápido no celular. */
export function VideoYoutube({ codigo, titulo }: { codigo: string; titulo: string }) {
  const [aberto, setAberto] = useState(false)
  if (aberto) return (
    <iframe className="aspect-video w-full rounded-lg bg-marinho" title={titulo} allowFullScreen
      src={`https://www.youtube-nocookie.com/embed/${codigo}?autoplay=1&rel=0`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />
  )
  return (
    <button type="button" onClick={() => setAberto(true)} aria-label={`Assistir: ${titulo}`} className="group relative block aspect-video w-full overflow-hidden rounded-lg bg-marinho">
      <img src={`https://i.ytimg.com/vi/${codigo}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover" />
      <span className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full bg-laranja text-marinho transition-transform group-hover:scale-110">
        <svg viewBox="0 0 24 24" className="ml-1 size-8" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      </span>
    </button>
  )
}
