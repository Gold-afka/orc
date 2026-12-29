import 'server-only'
import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from '@react-pdf/renderer'
import { LOGO, LOGO_PROPORCAO } from './logo'
import { brl, data, numero } from './formato'
import type { DadosOrcamento } from './validacao'

type V = number | string
export type Proposta = {
  id: string; numero: number; titulo: string; data: string; status: DadosOrcamento['status']; link_token: string | null
  client_id: string | null; cliente: string | null; telefone: string | null; endereco: string | null; observacoes: string | null
  bdi: V; imposto: V; subtotal: V; valor_bdi: V; valor_imposto: V; total: V
  itens: { descricao: string; unidade: string; quantidade: V; valor_unitario: V; total: V }[]
  autor: { nome: string; empresa: string | null; registro: string | null; telefone: string | null; email: string; logo: string | null; status: string }
}

const MARINHO = '#0B2545', LARANJA = '#F77F00', CINZA = '#5B6B82', LINHA = '#DDE2E9'
const s = StyleSheet.create({
  pagina: { paddingTop: 36, paddingBottom: 54, paddingHorizontal: 40, fontFamily: 'Helvetica', fontSize: 9.5, color: MARINHO, lineHeight: 1.35 },
  negrito: { fontFamily: 'Helvetica-Bold' },
  cinza: { color: CINZA },
  topo: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 3, borderBottomColor: LARANJA, paddingBottom: 12 },
  linha: { flexDirection: 'row', borderBottomWidth: 0.7, borderBottomColor: LINHA, paddingVertical: 6, paddingHorizontal: 6 },
  cabeca: { flexDirection: 'row', backgroundColor: MARINHO, color: '#fff', paddingVertical: 6, paddingHorizontal: 6, marginTop: 18, fontFamily: 'Helvetica-Bold' },
  n: { width: 22 }, desc: { flex: 1, paddingRight: 8 }, un: { width: 38 },
  qtd: { width: 58, textAlign: 'right' }, val: { width: 78, textAlign: 'right' },
  soma: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  rodape: { position: 'absolute', bottom: 24, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', color: CINZA, fontSize: 8 },
})

export function Folha({ o }: { o: Proposta }) {
  const a = o.autor
  const Soma = ({ t, v }: { t: string; v: V }) => <View style={s.soma}><Text>{t}</Text><Text>{brl(v)}</Text></View>
  return (
    <Document title={`Orçamento ${o.numero}: ${o.titulo}`} author={a.empresa || a.nome} language="pt-BR">
      <Page size="A4" style={s.pagina}>
        <View style={s.topo}>
          {a.logo && <Image src={a.logo} style={{ maxWidth: 90, maxHeight: 54, marginRight: 14, objectFit: 'contain' }} />}
          <View style={{ flex: 1, paddingRight: 16 }}>
            <Text style={[s.negrito, { fontSize: 15, lineHeight: 1.2, marginBottom: 4 }]}>{a.empresa || a.nome}</Text>
            {a.empresa && <Text>{a.nome}</Text>}
            {a.registro && <Text>{a.registro}</Text>}
            <Text style={s.cinza}>{[a.telefone, a.email].filter(Boolean).join('  |  ')}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Image src={LOGO} style={{ width: 110, height: 110 / LOGO_PROPORCAO, marginBottom: 8 }} />
            <Text style={[s.negrito, { fontSize: 13, lineHeight: 1.2, marginBottom: 4 }]}>Orçamento nº {o.numero}</Text>
            <Text style={s.cinza}>{data(o.data)}</Text>
          </View>
        </View>
        <Text style={[s.negrito, { fontSize: 16, lineHeight: 1.2, marginTop: 18 }]}>{o.titulo}</Text>
        {o.cliente && <Text style={{ marginTop: 6 }}><Text style={s.negrito}>Cliente: </Text>{o.cliente}{o.telefone ? `, ${o.telefone}` : ''}</Text>}
        {o.endereco && <Text style={{ marginTop: 2 }}><Text style={s.negrito}>Endereço: </Text>{o.endereco}</Text>}
        <View style={s.cabeca} fixed>
          <Text style={s.n}>#</Text><Text style={s.desc}>Descrição</Text><Text style={s.un}>Un.</Text>
          <Text style={s.qtd}>Quant.</Text><Text style={s.val}>Valor unit.</Text><Text style={s.val}>Total</Text>
        </View>
        {o.itens.map((i, n) => (
          <View key={n} style={s.linha} wrap={false}>
            <Text style={s.n}>{n + 1}</Text><Text style={s.desc}>{i.descricao}</Text><Text style={s.un}>{i.unidade}</Text>
            <Text style={s.qtd}>{numero(i.quantidade)}</Text><Text style={s.val}>{brl(i.valor_unitario)}</Text><Text style={s.val}>{brl(i.total)}</Text>
          </View>
        ))}
        <View style={{ width: 240, alignSelf: 'flex-end', marginTop: 14 }} wrap={false}>
          <Soma t="Subtotal" v={o.subtotal} />
          {Number(o.bdi) > 0 && <Soma t={`BDI (${numero(o.bdi)}%)`} v={o.valor_bdi} />}
          {Number(o.imposto) > 0 && <Soma t={`Imposto (${numero(o.imposto)}%)`} v={o.valor_imposto} />}
          <View style={[s.soma, s.negrito, { borderTopWidth: 1.5, borderTopColor: MARINHO, marginTop: 4, paddingTop: 7, fontSize: 13 }]}>
            <Text>Total</Text><Text>{brl(o.total)}</Text>
          </View>
        </View>
        {o.observacoes && <View style={{ marginTop: 18 }}><Text style={s.negrito}>Observações</Text><Text style={{ marginTop: 3 }}>{o.observacoes}</Text></View>}
        <View style={s.rodape} fixed>
          <Text>Feito com ConstruOrça</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}

export const nomeArquivo = (o: Proposta) =>
  `orcamento-${o.numero}-${o.titulo}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').slice(0, 80).toLowerCase()

export async function respostaPdf(o: Proposta) {
  const pdf = await renderToBuffer(<Folha o={o} />)
  return new Response(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${nomeArquivo(o)}.pdf"`, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  })
}
