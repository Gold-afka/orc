import Link from 'next/link'
import { Copiar } from '@/components/copiar'
import { Enviar, Formulario } from '@/components/form'
import { brl, data, numero, STATUS_ORC, whatsapp } from '@/lib/formato'
import { exigirAcesso } from '@/lib/sessao'
import { SITE } from '@/lib/site'
import { compartilhar, duplicar } from '../../acoes'
import { lerOrcamento } from '../../dados'
import { Totais } from '../../editor'

export const metadata = { title: 'Orçamento' }

export default async function Ver({ params }: PageProps<'/orcamentos/[id]/ver'>) {
  const { id } = await params
  const { supabase } = await exigirAcesso()
  const o = await lerOrcamento(supabase, id)
  const link = o.link_token && `${SITE}/p/${o.link_token}`
  const recado = `Olá${o.cliente ? `, ${o.cliente}` : ''}! Segue o orçamento "${o.titulo}", no valor de ${brl(o.total)}: ${link}`
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="tit">{o.titulo}</h1>
          <p className="mt-1 text-marinho/70">Nº {o.numero}, {data(o.data)} <span className={`selo ml-1 ${STATUS_ORC[o.status].cor}`}>{STATUS_ORC[o.status].nome}</span></p></div>
        <div className="flex flex-wrap gap-2">
          <a className="btn-p" href={`/orcamentos/${id}/pdf`} target="_blank">Gerar PDF</a>
          <Link className="btn-s" href={`/orcamentos/${id}`}>Editar</Link>
          <form action={duplicar}><input type="hidden" name="id" value={id} /><Enviar className="btn-s">Duplicar</Enviar></form>
        </div>
      </div>

      <section className="cartao mt-6">
        <h2 className="text-lg font-bold">Enviar ao cliente</h2>
        {link ? (
          <>
            <p className="mt-1 text-marinho/80">Quem tiver o link vê sempre a versão mais recente do PDF.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="btn-p" target="_blank" rel="noreferrer" href={whatsapp(o.telefone, recado)}>WhatsApp</a>
              <a className="btn-s" href={`mailto:?subject=${encodeURIComponent(`Orçamento: ${o.titulo}`)}&body=${encodeURIComponent(recado)}`}>E-mail</a>
              <Copiar texto={link} />
              <Formulario acao={compartilhar} botao="Desativar link" className="" classeBotao="btn-x" confirmar="Desativar o link? Quem já recebeu não vai mais conseguir abrir.">
                <input type="hidden" name="id" value={id} /><input type="hidden" name="ativo" value="0" />
              </Formulario>
            </div>
          </>
        ) : (
          <Formulario acao={compartilhar} botao="Criar link do PDF" className="mt-1 space-y-4" classeBotao="btn-p">
            <p className="text-marinho/80">Crie um link do PDF para mandar por WhatsApp ou e-mail.</p>
            <input type="hidden" name="id" value={id} /><input type="hidden" name="ativo" value="1" />
          </Formulario>
        )}
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="cartao">
          {(o.cliente || o.telefone || o.endereco) && (
            <dl className="mb-4 border-b border-marinho/10 pb-4">
              {o.cliente && <><dt className="sr-only">Cliente</dt><dd className="font-bold">{o.cliente}</dd></>}
              {o.telefone && <><dt className="sr-only">Telefone</dt><dd>{o.telefone}</dd></>}
              {o.endereco && <><dt className="sr-only">Endereço</dt><dd>{o.endereco}</dd></>}
            </dl>
          )}
          {o.itens.length === 0 ? <p className="py-6 text-center text-marinho/70">Este orçamento ainda não tem itens.</p> : (
            <ol className="divide-y divide-marinho/10">
              {o.itens.map((i, n) => (
                <li key={n} className="flex justify-between gap-4 py-3">
                  <span className="min-w-0"><span className="block break-words font-medium">{i.descricao}</span>
                    <span className="num text-sm text-marinho/70">{numero(i.quantidade)} {i.unidade} × {brl(i.valor_unitario)}</span></span>
                  <span className="num whitespace-nowrap font-semibold">{brl(i.total)}</span>
                </li>
              ))}
            </ol>
          )}
          {o.observacoes && <p className="mt-4 whitespace-pre-wrap border-t border-marinho/10 pt-4">{o.observacoes}</p>}
        </div>
        <Totais bdi={Number(o.bdi)} imposto={Number(o.imposto)} t={{ subtotal: Number(o.subtotal), valorBdi: Number(o.valor_bdi), valorImposto: Number(o.valor_imposto), total: Number(o.total) }} />
      </div>
    </>
  )
}
