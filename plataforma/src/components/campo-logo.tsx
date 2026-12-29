'use client'
import { useState } from 'react'

/** Logo da empresa. A imagem é reduzida no navegador antes de ir para o cadastro. */
export function CampoLogo({ inicial }: { inicial: string }) {
  const [logo, setLogo] = useState(inicial)
  const [erro, setErro] = useState('')
  async function escolher(arquivo?: File) {
    if (!arquivo) return
    try {
      const img = await createImageBitmap(arquivo)
      const z = Math.min(1, 480 / img.width, 240 / img.height)
      const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.width * z)), height: Math.max(1, Math.round(img.height * z)) })
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      setLogo(c.toDataURL('image/png')); setErro('')
    } catch { setErro('Não consegui abrir esta imagem. Use PNG ou JPG.') }
  }
  return (
    <div className="sm:col-span-2">
      <span className="rotulo">Logo da empresa (opcional)</span>
      <input type="hidden" name="logo" value={logo} />
      <div className="flex flex-wrap items-center gap-3">
        {logo && <img src={logo} alt="Logo da empresa" className="h-16 max-w-40 rounded-lg border border-marinho/10 object-contain p-1" />}
        <label className="btn-s cursor-pointer focus-within:outline-3 focus-within:outline-laranja">{logo ? 'Trocar imagem' : 'Escolher imagem'}
          <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={(e) => { escolher(e.target.files?.[0]); e.target.value = '' }} /></label>
        {logo && <button type="button" className="btn-x" onClick={() => setLogo('')}>Remover</button>}
      </div>
      {erro && <p role="alert" className="mt-2 text-alerta">{erro}</p>}
    </div>
  )
}
