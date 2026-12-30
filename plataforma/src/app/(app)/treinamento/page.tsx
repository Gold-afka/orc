import Link from 'next/link'
import { Vazio } from '@/components/lista'
import { VideoYoutube } from '@/components/video'
import { exigirAcesso } from '@/lib/sessao'
import { porAssunto, type Video } from '@/lib/treinamento'

export const metadata = { title: 'Treinamento' }

export default async function Treinamento() {
  const { supabase, eu } = await exigirAcesso()
  const { data, error } = await supabase.from('training_videos').select('id, youtube_id, titulo, descricao, assunto').order('ordem')
  if (error) throw error
  const grupos = porAssunto(data as Video[])
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="tit">Treinamento</h1>
        {eu.admin && <Link href="/admin/treinamento" className="btn-s btn-sm">Gerenciar vídeos</Link>}</div>
      <p className="mt-1 text-marinho/80">Vídeos para aprender a usar o ConstruOrça.</p>
      {grupos.length === 0 && <Vazio>Os vídeos de treinamento estão em preparação e vão aparecer aqui.</Vazio>}
      {grupos.map((g) => (
        <section key={g.assunto} className="mt-8">
          <h2 className="text-xl font-bold">{g.assunto}</h2>
          <ul className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {g.videos.map((v) => (
              <li key={v.id} className="cartao p-3">
                <VideoYoutube codigo={v.youtube_id} titulo={v.titulo} />
                <h3 className="mt-3 break-words px-1 font-bold">{v.titulo}</h3>
                {v.descricao && <p className="mt-1 whitespace-pre-line break-words px-1 text-marinho/80">{v.descricao}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
