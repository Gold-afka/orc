import { describe, expect, it } from 'vitest'
import { calcular, totalItem } from '@/lib/calculo'
import { csv } from '@/lib/csv'
import { lerNumero, whatsapp } from '@/lib/formato'
import { lerYoutube } from '@/lib/treinamento'
import { cadastro, caminhoInterno, lerDocumento, termo } from '@/lib/validacao'

describe('cálculo na tela', () => {
  it('reproduz o exemplo do documento', () => {
    expect(calcular([{ quantidade: 100, valor_unitario: 60 }, { quantidade: 200, valor_unitario: 20 }], 20, 5))
      .toEqual({ subtotal: 10000, valorBdi: 2000, valorImposto: 600, total: 12600 })
  })
  it('arredonda centavos como o banco, sem erro de ponto flutuante', () => {
    expect(totalItem({ quantidade: 1, valor_unitario: 1.01 })).toBe(1.01)
    expect(totalItem({ quantidade: 1.5, valor_unitario: 0.33 })).toBe(0.5) // 0,495
    expect(totalItem({ quantidade: 0.145, valor_unitario: 100 })).toBe(14.5)
    expect(calcular([{ quantidade: 1, valor_unitario: 0.1 }, { quantidade: 1, valor_unitario: 0.2 }], 0, 0).total).toBe(0.3)
  })
})
it('lê números como a pessoa digita', () => {
  expect(['1.234,56', '1234.56', '1.234', '12,5', 'R$ 10', '', '1.5'].map(lerNumero)).toEqual([1234.56, 1234.56, 1234, 12.5, 10, 0, 1.5])
  expect(['abc', '-5', '1,2,3', '.'].map(lerNumero)).toEqual([null, null, null, null])
})
it('valida CPF e CNPJ, inclusive o CNPJ com letras', () => {
  expect(lerDocumento('529.982.247-25')).toBe('52998224725')
  expect(lerDocumento('11.222.333/0001-81')).toBe('11222333000181')
  expect(lerDocumento('12.ABC.345/01DE-35')).toBe('12ABC34501DE35')
  for (const d of ['111.111.111-11', '529.982.247-24', '123', '']) expect(lerDocumento(d)).toBeNull()
})
it('não redireciona para fora do site', () => {
  expect(caminhoInterno('/orcamentos/novo')).toBe('/orcamentos/novo')
  for (const u of ['//mal.com', '/\\mal.com', 'https://mal.com', '/a?b=//x', undefined]) expect(caminhoInterno(u)).toBe('/painel')
})
it('exige aceite dos termos no cadastro', () => {
  const d = { nome: 'Ana Lima', email: ' ANA@x.com ', telefone: '(11) 91234-5678', senha: '12345678', tipo: 'arquiteto' }
  expect(cadastro.safeParse(d).success).toBe(false)
  expect(cadastro.parse({ ...d, aceite: 'on' }).email).toBe('ana@x.com')
})
it('limpa a busca, o CSV e o número do WhatsApp', () => {
  expect(termo('a,b)%*"')).toBe('a b')
  expect(csv([['=1+1', 'a"b', 1.5]])).toBe('\ufeff"\'=1+1";"a""b";1,5')
  expect(whatsapp('(11) 91234-5678', 'oi')).toBe('https://wa.me/5511912345678?text=oi')
})
it('acha o vídeo em qualquer formato de link do YouTube', () => {
  for (const l of ['https://youtu.be/abc_DEF-123?si=x', 'https://www.youtube.com/watch?v=abc_DEF-123&t=5s', 'https://m.youtube.com/watch?app=desktop&v=abc_DEF-123',
    'https://youtube.com/shorts/abc_DEF-123', 'https://studio.youtube.com/video/abc_DEF-123/edit', '<iframe src="https://www.youtube.com/embed/abc_DEF-123">'])
    expect(lerYoutube(l)).toBe('abc_DEF-123')
  for (const l of ['', 'abc', 'https://vimeo.com/123456789', 'https://www.youtube.com/@canal', 'https://youtu.be/curto']) expect(lerYoutube(l)).toBeNull()
})
