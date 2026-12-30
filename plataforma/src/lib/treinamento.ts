/** Assuntos da aba Treinamento, na ordem em que aparecem. */
export const ASSUNTOS = ['Primeiros passos', 'Orçamentos', 'SINAPI e preços', 'Leitura de projetos', 'Calculadoras', 'Proposta e PDF', 'Clientes', 'Diário de obra', 'Assinatura e conta', 'Outros']

export type Video = { id: string; youtube_id: string; titulo: string; descricao: string; assunto: string }

/** Código do vídeo a partir de qualquer link do YouTube, inclusive o do YouTube Studio. */
export const lerYoutube = (link: string) =>
  link.match(/(?:youtu\.be\/|studio\.youtube\.com\/video\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/)?.[1] ?? null

/** Junta os vídeos por assunto, mantendo a ordem de cada um. */
export function porAssunto(videos: Video[]) {
  const nomes = [...new Set([...ASSUNTOS, ...videos.map((v) => v.assunto)])]
  return nomes.map((assunto) => ({ assunto, videos: videos.filter((v) => v.assunto === assunto) })).filter((g) => g.videos.length)
}
