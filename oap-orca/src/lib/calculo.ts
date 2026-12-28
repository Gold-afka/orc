/**
 * Mesma conta do banco (função salvar_orcamento), usada para mostrar o total enquanto a pessoa digita.
 * O valor que vale é sempre o que o banco calcula ao salvar. Usa inteiros para não errar centavos.
 */
export type ItemValor = { quantidade: number; valor_unitario: number }

const inteiro = (n: number, casas: number) => BigInt(Math.round(Number((n * 10 ** casas).toPrecision(15))))
const dividir = (n: bigint, d: bigint) => (n * 2n + d) / (d * 2n) // meio para cima, valores não negativos

const totalItemCentavos = (i: ItemValor) =>
  dividir(inteiro(i.quantidade, 4) * inteiro(i.valor_unitario, 2), 10_000n)

export const totalItem = (i: ItemValor) => Number(totalItemCentavos(i)) / 100

export function calcular(itens: ItemValor[], bdi: number, imposto: number) {
  const subtotal = itens.reduce((s, i) => s + totalItemCentavos(i), 0n)
  const valorBdi = dividir(subtotal * inteiro(bdi, 4), 1_000_000n)
  const valorImposto = dividir((subtotal + valorBdi) * inteiro(imposto, 4), 1_000_000n)
  const r = (c: bigint) => Number(c) / 100
  return { subtotal: r(subtotal), valorBdi: r(valorBdi), valorImposto: r(valorImposto), total: r(subtotal + valorBdi + valorImposto) }
}
