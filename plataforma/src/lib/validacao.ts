import { z } from 'zod'
import { TIPOS } from './formato'
import { ASSUNTOS } from './treinamento'

export type Estado = { erro?: string; ok?: string; campos?: Record<string, string> } | undefined

const texto = (max: number) => z.string().trim().max(max, `Use até ${max} caracteres`)
const opcional = (max: number) => texto(max).optional().default('')
export const senha = z.string().min(8, 'A senha precisa de pelo menos 8 caracteres').max(72, 'Use até 72 caracteres')
export const email = z.string().trim().toLowerCase().pipe(z.email('E-mail inválido'))
const emailOpcional = z.union([z.literal(''), email]).optional().default('')
const telefone = z.string().trim().refine((v) => { const n = v.replace(/\D/g, '').length; return n >= 10 && n <= 13 }, 'Informe o WhatsApp com DDD')

export const cadastro = z.object({
  nome: texto(120).min(3, 'Informe seu nome completo'),
  email, telefone, senha,
  tipo: z.enum(Object.keys(TIPOS) as [string, ...string[]], 'Escolha uma opção'),
  aceite: z.literal('on', 'É preciso aceitar os termos para criar a conta'),
})

export const perfil = z.object({
  nome: texto(120).min(3, 'Informe seu nome completo'),
  telefone,
  tipo: z.enum(Object.keys(TIPOS) as [string, ...string[]], 'Escolha uma opção'),
  empresa: opcional(120), registro: opcional(40),
  logo: z.string().max(300_000, 'A imagem ficou grande demais').regex(/^(data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+)?$/, 'Use uma imagem PNG ou JPG').optional().default(''),
})

export const cliente = z.object({
  nome: texto(120).min(1, 'Informe o nome'),
  telefone: opcional(30), email: emailOpcional, endereco: opcional(300),
})

const valor = z.number('Valor inválido').min(0, 'Use um valor positivo').max(999_999_999, 'Valor muito alto')
export const preco = z.object({
  descricao: texto(500).min(1, 'Informe a descrição'),
  unidade: texto(12).min(1, 'Informe a unidade'),
  preco: valor,
})

export const video = z.object({
  titulo: texto(160).min(1, 'Informe o título'),
  assunto: z.enum(ASSUNTOS as [string, ...string[]], 'Escolha o assunto'),
  descricao: opcional(1000),
})

export const orcamento = z.object({
  titulo: texto(160).min(1, 'Dê um título ao orçamento'),
  client_id: z.uuid().nullable(),
  cliente: opcional(120), telefone: opcional(30), endereco: opcional(300), observacoes: opcional(4000),
  data: z.iso.date('Data inválida'),
  status: z.enum(['rascunho', 'enviado', 'aprovado', 'recusado']),
  bdi: z.number('BDI inválido').min(0).max(999, 'BDI muito alto'),
  imposto: z.number('Imposto inválido').min(0).max(100, 'O imposto vai até 100%'),
  itens: z.array(z.object({
    descricao: texto(500).min(1, 'Todo item precisa de descrição'),
    unidade: texto(12).min(1, 'Todo item precisa de unidade'),
    quantidade: valor, valor_unitario: valor,
  })).max(1000, 'Limite de 1000 itens por orçamento'),
})
export type DadosOrcamento = z.infer<typeof orcamento>

/** CPF ou CNPJ (inclusive o CNPJ com letras), conferindo os dígitos verificadores. */
export function lerDocumento(txt: string): string | null {
  const d = txt.toUpperCase().replace(/[^0-9A-Z]/g, '')
  if (/^(.)\1+$/.test(d)) return null
  const dv = (base: string, pesos: number[]) => {
    const r = [...base].reduce((s, c, i) => s + (c.charCodeAt(0) - 48) * pesos[i], 0) % 11
    return r < 2 ? 0 : 11 - r
  }
  if (/^\d{11}$/.test(d)) {
    const p = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]
    return dv(d.slice(0, 9), p.slice(1)) === +d[9] && dv(d.slice(0, 10), p) === +d[10] ? d : null
  }
  if (/^[0-9A-Z]{12}\d{2}$/.test(d)) {
    const p = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    return dv(d.slice(0, 12), p.slice(1)) === +d[12] && dv(d.slice(0, 13), p) === +d[13] ? d : null
  }
  return null
}

/** Só aceita caminhos internos, para o login não virar ponte para outro site. */
export const caminhoInterno = (v: unknown, padrao = '/painel') =>
  typeof v === 'string' && /^\/(?![/\\])[\w\-/]*$/.test(v) ? v : padrao

export const erroZod = (e: z.ZodError) => e.issues[0]?.message ?? 'Confira os campos'
/** O que a pessoa digitou, menos as senhas, para devolver aos campos quando há erro. */
export function digitado(form: FormData) {
  return Object.fromEntries([...form].filter(([k, v]) => typeof v === 'string' && !k.startsWith('$') && !/senha/.test(k))) as Record<string, string>
}

/** Limpa o texto de busca para usar em filtros do banco. */
export const termo = (v: string | undefined) => (v ?? '').replace(/[,()%*\\":]/g, ' ').trim().slice(0, 80)
