'use client'
import { useEffect, useState } from 'react'
import { APP_URL } from '@/lib/site'
import { supabaseNavegador } from '@/lib/supabase/navegador'

type Resposta = { dados?: unknown; versao?: number; erro?: 'conflito' | 'bloqueado' | 'conexao' }
declare global {
  /** Ponte que o aplicativo procura na página que o hospeda (ver "conta na nuvem" em ui.js). */
  interface Window { construorcaNuvem?: { conta: string; nome: string; ler(): Promise<Resposta>; gravar(dados: unknown, versao: number): Promise<Resposta> } }
}

/** Mostra o aplicativo completo e liga o salvamento dele à conta da pessoa. */
export function Aplicativo({ conta, nome }: { conta: string; nome: string }) {
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    const db = supabaseNavegador()
    window.construorcaNuvem = {
      conta, nome,
      async ler() {
        const { data, error } = await db.from('app_dados').select('dados, versao').eq('user_id', conta).maybeSingle()
        if (error) return { erro: 'conexao' }
        return data ?? { versao: 0 }
      },
      async gravar(dados, versao) {
        const { data, error } = await db.rpc('salvar_app', { p_dados: dados, p_versao: versao })
        if (!error) return { versao: data as number }
        return { erro: error.code === 'PT409' ? 'conflito' : error.code === '42501' ? 'bloqueado' : 'conexao' }
      },
    }
    setPronto(true)
    return () => { delete window.construorcaNuvem }
  }, [conta, nome])
  if (!pronto) return <p className="p-8 text-center">Abrindo o ConstruOrça…</p>
  return <iframe src={APP_URL} title="ConstruOrça" className="aplicativo" allow="clipboard-write" />
}
