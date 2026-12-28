const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const TZ = 'America/Sao_Paulo'

export const brl = (v: number | string | null | undefined) => moeda.format(Number(v ?? 0)).replace(/\u00a0/g, ' ')
export const numero = (v: number | string, max = 4) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: max }).format(Number(v))

/** Lê "1.234,56", "1234,56" ou "1234.56". Devolve null quando não é um número válido. */
export function lerNumero(txt: string): number | null {
  let t = txt.replace(/R\$|\s|%/g, '')
  if (t === '') return 0
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  return /^\d+(\.\d*)?$|^\.\d+$/.test(t) ? Number(t) : null
}
/** Número para dentro de um campo de texto, sem separador de milhar. */
export const paraCampo = (v: number | string | null | undefined) =>
  v == null || v === '' ? '' : String(Number(v)).replace('.', ',')

/** Valor em reais para dentro de um campo de texto: 89,9 vira "89,90". */
export const paraCampoValor = (v: number | string | null | undefined) =>
  v == null || v === '' ? '' : Number(v).toFixed(2).replace('.', ',')

/** Datas sem hora ("2026-12-28") são tratadas como texto, para o fuso não mudar o dia. */
export function data(v: string | null | undefined) {
  if (!v) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v.split('-').reverse().join('/')
  return new Date(v).toLocaleDateString('pt-BR', { timeZone: TZ })
}
/** Hoje no horário de Brasília, em AAAA-MM-DD. */
export const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ })

export const TIPOS: Record<string, string> = {
  engenheiro: 'Engenheiro civil', arquiteto: 'Arquiteto', tecnico: 'Técnico em edificações',
  empreiteiro: 'Empreiteiro', autonomo: 'Autônomo', escritorio: 'Escritório de engenharia',
  construtora: 'Construtora', outro: 'Outro',
}
export const SITUACOES: Record<string, { nome: string; cor: string }> = {
  trial: { nome: 'Teste grátis', cor: 'bg-marinho/10 text-marinho' },
  active: { nome: 'Ativa', cor: 'bg-verde/15 text-verde-escuro' },
  overdue: { nome: 'Pagamento em atraso', cor: 'bg-alerta/10 text-alerta' },
  canceled: { nome: 'Cancelada', cor: 'bg-black/10 text-black/70' },
  expired: { nome: 'Vencida', cor: 'bg-alerta/10 text-alerta' },
  suspended: { nome: 'Suspensa', cor: 'bg-alerta/10 text-alerta' },
}
export const STATUS_ORC: Record<string, { nome: string; cor: string }> = {
  rascunho: { nome: 'Rascunho', cor: 'bg-black/10 text-black/70' },
  enviado: { nome: 'Enviado', cor: 'bg-marinho/10 text-marinho' },
  aprovado: { nome: 'Aprovado', cor: 'bg-verde/15 text-verde-escuro' },
  recusado: { nome: 'Recusado', cor: 'bg-alerta/10 text-alerta' },
}

/** Link do WhatsApp. Números brasileiros sem código do país recebem o 55. */
export function whatsapp(telefone: string | null | undefined, texto: string) {
  let n = (telefone ?? '').replace(/\D/g, '')
  if (n.length === 10 || n.length === 11) n = '55' + n
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`
}
