import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { calcular } from '@/lib/calculo'
import { beforeAll, beforeEach, afterEach, describe, expect, it } from 'vitest'

// Banco de verdade em memória, com o mínimo do Supabase (auth.users, auth.uid e os papéis).
const db = new PGlite()
const ANA = '00000000-0000-0000-0000-00000000000a'
const BIA = '00000000-0000-0000-0000-00000000000b'
const ADM = '00000000-0000-0000-0000-0000000000ad'

async function como<T = Record<string, any>>(user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? ''])
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
    return (await tx.query<T>(sql, params)).rows
  })
}
const raiz = async (sql: string, p: unknown[] = []) => (await db.query<Record<string, any>>(sql, p)).rows
const salvar = async (user: string, dados: object, id: string | null = null) =>
  (await como(user, 'select salvar_orcamento($1, $2) id', [id, JSON.stringify(dados)]))[0].id as string
const orc = (extra = {}) => ({
  titulo: 'Casa', data_emissao: '2026-12-28', bdi_percentual: 20, imposto_percentual: 5,
  itens: [{ descricao: 'Alvenaria', unidade: 'm²', quantidade: 100, valor_unitario: 60 },
          { descricao: 'Reboco', unidade: 'm²', quantidade: 200, valor_unitario: 20 }], ...extra,
})
const vencer = (u: string) => raiz(`update subscriptions set vencimento = now() - interval '1 hour' where user_id = $1`, [u])
const situacao = async (u: string) => (await como(u, 'select minha_situacao() s'))[0].s

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`)
  const dir = new URL('../supabase/migrations/', import.meta.url)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
})

beforeEach(async () => {
  for (const [id, nome] of [[ANA, 'Ana'], [BIA, 'Bia'], [ADM, 'Admin']])
    await raiz(`insert into auth.users values ($1, $2, $3, now())`,
      [id, `${nome}@x.com`, JSON.stringify({ nome, tipo: 'engenheiro', aceite_termos: 'true' })])
  await raiz(`update profiles set role = 'admin' where id = $1`, [ADM])
})
afterEach(async () => { await raiz('delete from auth.users'); await raiz('delete from payments'); await raiz('delete from webhook_events') })

describe('cálculo', () => {
  it('reproduz o exemplo do documento', async () => {
    const id = await salvar(ANA, orc())
    const [b] = await como(ANA, 'select * from budgets where id = $1', [id])
    expect([b.subtotal, b.bdi_valor, b.imposto_valor, b.total]).toEqual(['10000.00', '2000.00', '600.00', '12600.00'])
  })
  it('regravar troca os itens e o usuário não consegue gravar um total direto', async () => {
    const id = await salvar(ANA, orc())
    await salvar(ANA, orc({ itens: [{ descricao: 'x', quantidade: 1.5, valor_unitario: 0.33 }], bdi_percentual: 0, imposto_percentual: 0 }), id)
    expect((await como(ANA, 'select total from budgets'))[0].total).toBe('0.50')
    await expect(como(ANA, 'update budgets set total = 1')).rejects.toThrow(/permission denied/)
  })
  it('duplica com número novo e os mesmos itens', async () => {
    const id = await salvar(ANA, orc())
    const [{ n }] = await como(ANA, 'select duplicar_orcamento($1) n', [id])
    const [b] = await como(ANA, 'select numero, total, (select count(*)::int from budget_items where budget_id = b.id) itens from budgets b where id = $1', [n])
    expect(b).toEqual({ numero: 2, total: '12600.00', itens: 2 })
  })
})

describe('critério de aceite do cálculo', () => {
  it('5 itens, BDI de 20% e imposto de 10%', async () => {
    const itens = [[12.5, 89.9], [32, 38.5], [14.355, 92], [4, 210], [1, 1850]].map(([quantidade, valor_unitario], i) => ({ descricao: `Item ${i}`, unidade: 'un', quantidade, valor_unitario }))
    const id = await salvar(ANA, orc({ itens, imposto_percentual: 10 }))
    const [b] = await como(ANA, 'select * from budgets where id = $1', [id])
    // 1123,75 + 1232,00 + 1320,66 + 840,00 + 1850,00
    expect([b.subtotal, b.bdi_valor, b.imposto_valor, b.total]).toEqual(['6366.41', '1273.28', '763.97', '8403.66'])
    expect(calcular(itens, 20, 10)).toEqual({ subtotal: 6366.41, valorBdi: 1273.28, valorImposto: 763.97, total: 8403.66 })
  })
})

describe('isolamento entre usuários', () => {
  it('ninguém vê, altera, apaga, duplica ou compartilha orçamento de outro', async () => {
    const id = await salvar(ANA, orc())
    expect(await como(BIA, 'select * from budgets')).toEqual([])
    expect(await como(BIA, 'select * from budget_items')).toEqual([])
    await expect(salvar(BIA, orc(), id)).rejects.toThrow(/não encontrado/)
    await expect(como(BIA, 'select duplicar_orcamento($1)', [id])).rejects.toThrow(/não encontrado/)
    await expect(como(BIA, 'select compartilhar_orcamento($1, true)', [id])).rejects.toThrow(/não encontrado/)
    await como(BIA, 'delete from budgets where id = $1', [id])
    expect(await como(ANA, 'select id from budgets')).toHaveLength(1)
  })
  it('clientes, preços, cadastro e pagamentos também são separados', async () => {
    const [c] = await como(ANA, `insert into clients (nome) values ('Cliente') returning id`)
    await como(ANA, `insert into price_table (descricao, unidade, preco) values ('Cimento', 'sc', 40)`)
    for (const t of ['clients', 'price_table']) expect(await como(BIA, `select * from ${t}`)).toEqual([])
    expect(await como(BIA, 'select id from profiles')).toEqual([{ id: BIA }])
    await expect(salvar(BIA, orc({ client_id: c.id }))).rejects.toThrow(/Cliente não encontrado/)
  })
  it('o usuário não muda papel, status, assinatura nem cria preço global', async () => {
    await expect(como(ANA, `update profiles set role = 'admin'`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, `update profiles set status = 'ativo'`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, `update subscriptions set vencimento = now() + interval '9 years'`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, `insert into price_table (descricao, unidade, preco, global) values ('x', 'un', 1, true)`)).rejects.toThrow(/row-level security/)
    await expect(como(ANA, `select processar_evento_asaas('{}')`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, 'select gerar_avisos()')).rejects.toThrow(/permission denied/)
    await expect(como(ANA, 'select * from admin_usuarios()')).rejects.toThrow(/Somente administradores/)
    await expect(como(ANA, `select private.situacao('${BIA}')`)).rejects.toThrow(/permission denied/)
  })
  it('visitante só lê os planos', async () => {
    expect(await como(null, 'select id from plans')).toHaveLength(3)
    for (const t of ['profiles', 'budgets', 'clients', 'payments', 'webhook_events'])
      await expect(como(null, `select * from ${t}`)).rejects.toThrow(/permission denied/)
    await expect(como(null, 'select minha_situacao()')).rejects.toThrow(/permission denied/)
  })
  it('preço global do admin aparece para todos e só o admin edita', async () => {
    await como(ADM, `insert into price_table (descricao, unidade, preco, global) values ('Global', 'un', 10, true)`)
    expect(await como(ANA, 'select descricao from price_table')).toHaveLength(1)
    expect(await como(ANA, `update price_table set preco = 1 returning id`)).toEqual([])
    expect(await como(ANA, `delete from price_table returning id`)).toEqual([])
  })
})

describe('teste, vencimento e bloqueio', () => {
  it('o teste de 15 dias só começa com o e-mail confirmado', async () => {
    const id = '00000000-0000-0000-0000-00000000000c'
    await raiz(`insert into auth.users values ($1, 'c@x.com', '{"tipo":"hacker"}', null)`, [id])
    expect((await situacao(id)).acesso).toBe(false)
    await raiz('update auth.users set email_confirmed_at = now() where id = $1', [id])
    expect(await situacao(id)).toMatchObject({ acesso: true, situacao: 'trial', dias: 15 })
  })
  it('vencido bloqueia toda escrita, mas mantém os dados e a consulta', async () => {
    const id = await salvar(ANA, orc())
    await vencer(ANA)
    expect(await como(ANA, 'delete from budgets returning id')).toEqual([])
    await expect(como(ANA, `select salvar_app('{"budgets":[]}', 0)`)).rejects.toThrow(/Acesso bloqueado/)
    await expect(como(ANA, 'select compartilhar_orcamento($1, true)', [id])).rejects.toThrow(/Acesso bloqueado/)
    await expect(salvar(ANA, orc(), id)).rejects.toThrow(/Acesso bloqueado/)
    await expect(como(ANA, `insert into clients (nome) values ('x')`)).rejects.toThrow(/row-level security/)
    expect(await situacao(ANA)).toMatchObject({ acesso: false, situacao: 'expired', orcamentos: 1 })
    await como(ADM, 'select admin_liberar_dias($1, 10)', [ANA])
    expect(await como(ANA, 'select id from budgets')).toEqual([{ id }])
  })
  it('suspender bloqueia mesmo dentro do prazo e liberar devolve o acesso', async () => {
    await como(ADM, `select admin_definir_status($1, 'bloqueado')`, [ANA])
    expect(await situacao(ANA)).toMatchObject({ acesso: false, situacao: 'suspended' })
    await como(ADM, `select admin_definir_status($1, 'ativo')`, [ANA])
    expect((await situacao(ANA)).acesso).toBe(true)
  })
  it('avisa a 5, 3 e 1 dia, sem repetir, e quando vence', async () => {
    const titulos: string[] = []
    for (const dias of [6, 5, 4, 3, 2, 1, 0, -1]) {
      await raiz(`update subscriptions set vencimento = ((private.hoje() + $2::int) + time '23:00') at time zone 'America/Sao_Paulo' where user_id = $1`, [ANA, dias])
      await raiz('select gerar_avisos()'); await raiz('select gerar_avisos()')
      titulos.push(String((await raiz('select count(*)::int n from notifications where user_id = $1', [ANA]))[0].n))
      await raiz('delete from notifications')
    }
    expect(titulos).toEqual(['0', '1', '1', '1', '1', '1', '1', '1'])
  })
})

describe('dados do aplicativo', () => {
  it('cada conta tem os seus, e uma gravação antiga não passa por cima da nova', async () => {
    const gravar = async (v: number, d = '{"budgets":[1]}') => (await como(ANA, 'select salvar_app($1, $2) v', [d, v]))[0].v
    expect(await gravar(0)).toBe(1)
    expect(await gravar(1)).toBe(2)
    await expect(gravar(1)).rejects.toThrow(/outro aparelho/)
    await expect(gravar(0)).rejects.toThrow(/outro aparelho/)
    expect(await como(BIA, 'select * from app_dados')).toEqual([])
    await expect(como(BIA, `update app_dados set versao = 9`)).rejects.toThrow(/permission denied/)
  })
})

describe('treinamento', () => {
  const novo = (u: string, y: string, assunto = 'Orçamentos') =>
    como(u, `insert into training_videos (youtube_id, titulo, assunto) values ($1, $1, $2) returning id`, [y, assunto])
  const ordem = async (u: string) => (await como(u, 'select youtube_id y from training_videos order by ordem')).map((v) => v.y[0]).join('')
  afterEach(() => raiz('delete from training_videos'))

  it('só o admin grava, e só quem tem acesso assiste', async () => {
    const [{ id }] = await novo(ADM, 'aaaaaaaaaaa')
    await expect(novo(ANA, 'bbbbbbbbbbb')).rejects.toThrow(/row-level security/)
    expect(await como(ANA, `update training_videos set titulo = 'x' returning id`)).toEqual([])
    expect(await como(ANA, 'delete from training_videos returning id')).toEqual([])
    await expect(como(ANA, 'select mover_video($1, true)', [id])).rejects.toThrow(/Somente administradores/)
    expect(await ordem(ANA)).toBe('a')
    await vencer(ANA)
    expect(await ordem(ANA)).toBe('')
    await expect(como(null, 'select * from training_videos')).rejects.toThrow(/permission denied/)
  })
  it('sobe e desce dentro do assunto, e recusa vídeo repetido', async () => {
    const ids: Record<string, string> = {}
    for (const [l, a] of [['a', 'Orçamentos'], ['x', 'SINAPI e preços'], ['b', 'Orçamentos'], ['c', 'Orçamentos']]) ids[l] = (await novo(ADM, l.repeat(11), a))[0].id
    const mover = (l: string, subir: boolean) => como(ADM, 'select mover_video($1, $2)', [ids[l], subir])
    await mover('b', true)
    expect(await ordem(ANA)).toBe('bxac')
    await mover('b', true); await mover('x', false) // já estão na ponta
    expect(await ordem(ANA)).toBe('bxac')
    await mover('a', false)
    expect(await ordem(ANA)).toBe('bxca')
    await expect(novo(ADM, 'aaaaaaaaaaa')).rejects.toThrow(/duplicate key/)
  })
})

describe('Asaas', () => {
  let n = 0, sub = ''
  const evento = async (event: string, pay: object = {}, id = `evt_${++n}`) =>
    (await raiz('select processar_evento_asaas($1) r', [JSON.stringify({ id, event, payment: {
      id: 'pay_1', subscription: 'sub_1', externalReference: `${sub}:mensal`, value: 49.9, billingType: 'PIX', dueDate: '2026-12-28', ...pay } })]))[0].r
  const ass = async () => (await raiz(`select s.status, slug, round(extract(epoch from vencimento - now()) / 86400)::int dias
    from subscriptions s join plans p on p.id = plan_id where s.id = $1`, [sub]))[0]
  beforeEach(async () => {
    await vencer(ANA)
    sub = (await raiz(`update subscriptions set asaas_subscription_id = 'sub_1' where user_id = $1 returning id`, [ANA]))[0].id
  })

  it('pagamento libera na hora: 30 dias no mensal e 365 no anual', async () => {
    expect(await evento('PAYMENT_CREATED')).toBe('pendente')
    expect((await situacao(ANA)).acesso).toBe(false)
    expect(await evento('PAYMENT_RECEIVED')).toBe('pago')
    expect(await ass()).toEqual({ status: 'active', slug: 'mensal', dias: 30 })
    expect(await situacao(ANA)).toMatchObject({ acesso: true, situacao: 'active', plano: 'Mensal' })
    await evento('PAYMENT_RECEIVED', { id: 'pay_2', externalReference: `${sub}:anual`, value: 497 })
    expect(await ass()).toEqual({ status: 'active', slug: 'anual', dias: 395 })
  })
  it('evento repetido, confirmado e recebido não somam prazo duas vezes', async () => {
    await evento('PAYMENT_CONFIRMED', {}, 'evt_x')
    expect(await evento('PAYMENT_CONFIRMED', {}, 'evt_x')).toBe('duplicado')
    expect(await evento('PAYMENT_RECEIVED')).toBe('já aplicado')
    expect((await ass()).dias).toBe(30)
    expect(await raiz(`select status from payments`)).toEqual([{ status: 'received' }])
    expect(await raiz(`select * from notifications where tipo = 'payment'`)).toHaveLength(1)
  })
  it('atraso bloqueia na hora, e pagar depois libera', async () => {
    await evento('PAYMENT_RECEIVED')
    await evento('PAYMENT_OVERDUE', { id: 'pay_2' })
    expect(await situacao(ANA)).toMatchObject({ acesso: false, situacao: 'overdue' })
    await evento('PAYMENT_RECEIVED', { id: 'pay_2' })
    expect(await situacao(ANA)).toMatchObject({ acesso: true, situacao: 'active' })
    expect(await evento('PAYMENT_OVERDUE', { id: 'pay_2' })).toBe('fora de ordem')
  })
  it('estorno cancela e tira o acesso; pagamento reenviado depois não devolve', async () => {
    await evento('PAYMENT_RECEIVED')
    expect(await evento('PAYMENT_REFUNDED')).toBe('estornado')
    expect(await situacao(ANA)).toMatchObject({ acesso: false, situacao: 'canceled' })
    expect(await evento('PAYMENT_RECEIVED')).toBe('já aplicado')
    expect((await situacao(ANA)).acesso).toBe(false)
  })
  it('cancelar mantém o acesso até o fim do período pago', async () => {
    await evento('PAYMENT_RECEIVED')
    await raiz('select processar_evento_asaas($1)', [JSON.stringify({ id: 'evt_c', event: 'SUBSCRIPTION_DELETED', subscription: { id: 'sub_1' } })])
    expect(await situacao(ANA)).toMatchObject({ acesso: true, situacao: 'canceled' })
  })
  it('fatura velha de um plano trocado não bloqueia a assinatura atual', async () => {
    await evento('PAYMENT_RECEIVED')
    await evento('PAYMENT_OVERDUE', { id: 'pay_velha', subscription: 'sub_velha' })
    expect((await situacao(ANA)).acesso).toBe(true)
  })
  it('ignora cobranças que não são do sistema', async () => {
    expect(await evento('PAYMENT_RECEIVED', { subscription: 'sub_outra', externalReference: null })).toBe('ignorado')
    expect(await evento('PAYMENT_RECEIVED', { subscription: null, externalReference: 'NF 123' })).toBe('ignorado')
  })
  it('receita e filtros do painel administrativo', async () => {
    await evento('PAYMENT_RECEIVED')
    const [{ r }] = await como(ADM, 'select admin_resumo() r')
    expect(r).toMatchObject({ usuarios: 2, ativos: 2, teste: 1, vencidos: 0 })
    expect(r.receita.at(-1).valor).toBe(49.9)
    expect(await como(ADM, `select nome, pago from admin_usuarios('ana', 'ativos')`)).toEqual([{ nome: 'Ana', pago: '49.90' }])
  })
})
