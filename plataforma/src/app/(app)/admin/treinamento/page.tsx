import Link from 'next/link'
import { Campo, Enviar, Formulario, Selecao } from '@/components/form'
import { Vazio } from '@/components/lista'
import { exigirAdmin } from '@/lib/sessao'
import { ASSUNTOS, porAssunto, type Video } from '@/lib/treinamento'
import { excluirVideo, moverVideo, salvarVideo } from './acoes'

export const metadata = { title: 'Vídeos de treinamento' }

const OPCOES = Object.fromEntries(ASSUNTOS.map((a) => [a, a]))

function Ficha({ v }: { v?: Video }) {
  return (
    <Formulario acao={salvarVideo} botao={v ? 'Salvar alterações' : 'Adicionar vídeo'} className="mt-4 grid gap-4 sm:grid-cols-2" classeBotao="btn-p sm:justify-self-start">
      {v && <input type="hidden" name="id" value={v.id} />}
      <div className="sm:col-span-2"><Campo rotulo="Link do YouTube" name="link" required inputMode="url" placeholder="https://youtu.be/..." defaultValue={v && `https://youtu.be/${v.youtube_id}`}
        dica="No YouTube, deixe o vídeo como “Não listado”. Vídeo “Privado” não abre aqui." /></div>
      <Campo rotulo="Título" name="titulo" required maxLength={160} defaultValue={v?.titulo} />
      <Selecao rotulo="Assunto" name="assunto" required opcoes={OPCOES} vazio="Escolha o assunto" defaultValue={v?.assunto} />
      <div className="sm:col-span-2"><Campo rotulo="Descrição (opcional)" name="descricao" maxLength={1000} defaultValue={v?.descricao} /></div>
    </Formulario>
  )
}

function Mover({ v, para, fim }: { v: Video; para: 'cima' | 'baixo'; fim: boolean }) {
  if (fim) return null
  return (
    <form action={moverVideo}><input type="hidden" name="id" value={v.id} /><input type="hidden" name="para" value={para} />
      <Enviar className="min-h-11 underline">{para === 'cima' ? 'Subir' : 'Descer'}</Enviar></form>
  )
}

export default async function AdminTreinamento() {
  const { supabase } = await exigirAdmin()
  const { data, error } = await supabase.from('training_videos').select('id, youtube_id, titulo, descricao, assunto').order('ordem')
  if (error) throw error
  const lista = data as Video[]
  return (
    <>
      <Link href="/admin" className="inline-flex min-h-11 items-center underline">Voltar à administração</Link>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="tit">Vídeos de treinamento</h1>
        <Link href="/treinamento" className="btn-s btn-sm">Ver como usuário</Link></div>
      <details key={`novo${lista.map((v) => v.id)}`} className="cartao mt-5" open={lista.length === 0}>
        <summary className="flex min-h-11 items-center text-lg font-bold">Adicionar vídeo</summary><Ficha /></details>
      {lista.length === 0 && <Vazio>Nenhum vídeo ainda. O primeiro que você adicionar já aparece para os usuários.</Vazio>}
      {porAssunto(lista).map((g) => (
        <section key={g.assunto} className="mt-8">
          <h2 className="text-xl font-bold">{g.assunto}</h2>
          <ul className="mt-3 divide-y divide-marinho/10 rounded-xl border border-marinho/10 bg-white">
            {g.videos.map((v, i) => (
              <li key={`${v.id}${v.youtube_id}${v.titulo}${v.descricao}`} className="px-4 py-3">
                <p className="break-words font-medium">{v.titulo}</p>
                <div className="flex flex-wrap items-start gap-x-4">
                  <details className="open:w-full"><summary className="inline-flex min-h-11 items-center underline">Editar</summary><Ficha v={v} /></details>
                  <Mover v={v} para="cima" fim={i === 0} />
                  <Mover v={v} para="baixo" fim={i === g.videos.length - 1} />
                  <form action={excluirVideo}><input type="hidden" name="id" value={v.id} />
                    <Enviar className="min-h-11 text-alerta underline" confirmar={`Remover "${v.titulo}" do treinamento? O vídeo continua no seu YouTube.`}>Remover</Enviar></form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
