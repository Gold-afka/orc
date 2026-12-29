// Navegação do Next, versão navegador: a rota fica depois do # no endereço.
export class Ir extends Error { constructor(u) { super('ir'); this.u = u } }
export const N = { atualizar() {}, recado() {} }
export const rota = () => location.hash.slice(1) || '/'
export const ir = (u) => { if (rota() === u) N.atualizar(true); else location.hash = u }
export const redirect = (u) => { const d = /^https:/.test(u) ? '/fatura' : u; setTimeout(() => ir(d)); throw new Ir(d) }
export const notFound = () => redirect('/orcamentos')
export const revalidatePath = () => setTimeout(() => N.atualizar())
export const useRouter = () => ({ push: ir })
export const usePathname = () => rota().split('?')[0]
