/** CSV para o Excel em português. Textos que começam com = + - @ ganham um apóstrofo para não virarem fórmula. */
export function csv(linhas: (string | number | null | undefined)[][]) {
  const celula = (v: string | number | null | undefined) => {
    if (typeof v === 'number') return String(v).replace('.', ',')
    const t = v ?? ''
    return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`
  }
  return '\ufeff' + linhas.map((l) => l.map(celula).join(';')).join('\r\n')
}
