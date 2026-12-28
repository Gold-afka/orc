import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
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
  titulo: 'Casa', data: '2026-12-28', bdi: 20, imposto: 5,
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
  await raiz(`update users set papel = 'admin' where id = $1`, [ADM])
})
afterEach(async () => { await raiz('delete from auth.users'); await raiz('delete from payments'); await raiz('delete from asaas_events') })

describe('cálculo', () => {
  it('reproduz o exemplo do documento', async () => {
    const id = await salvar(ANA, orc())
    const [b] = await como(ANA, 'select * from budgets where id = $1', [id])
    expect([b.subtotal, b.valor_bdi, b.valor_imposto, b.total]).toEqual(['10000.00', '2000.00', '600.00', '12600.00'])
  })
  it('regravar troca os itens e o usuário não consegue gravar um total direto', async () => {
    const id = await salvar(ANA, orc())
    await salvar(ANA, orc({ itens: [{ descricao: 'x', quantidade: 1.5, valor_unitario: 0.33 }], bdi: 0, imposto: 0 }), id)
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
    await como(ANA, `insert into price_table (descricao, preco) values ('Cimento', 40)`)
    for (const t of ['clients', 'price_table']) expect(await como(BIA, `select * from ${t}`)).toEqual([])
    expect(await como(BIA, 'select id from users')).toEqual([{ id: BIA }])
    await expect(salvar(BIA, orc({ client_id: c.id }))).rejects.toThrow(/Cliente não encontrado/)
  })
  it('o usuário não muda papel, status, assinatura nem cria preço global', async () => {
    await expect(como(ANA, `update users set papel = 'admin'`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, `update users set status = 'ativo'`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, `update subscriptions set vencimento = now() + interval '9 years'`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, `insert into price_table (descricao, preco, global) values ('x', 1, true)`)).rejects.toThrow(/row-level security/)
    await expect(como(ANA, `select processar_evento_asaas('{}')`)).rejects.toThrow(/permission denied/)
    await expect(como(ANA, 'select gerar_avisos()')).rejects.toThrow(/permission denied/)
    await expect(como(ANA, 'select * from admin_usuarios()')).rejects.toThrow(/Somente administradores/)
    await expect(como(ANA, `select private.situacao('${BIA}')`)).rejects.toThrow(/permission denied/)
  })
  it('visitante só lê os planos', async () => {
    expect(await como(null, 'select id from plans')).toHaveLength(3)
    for (const t of ['users', 'budgets', 'clients', 'payments', 'asaas_events'])
      await expect(como(null, `select * from ${t}`)).rejects.toThrow(/permission denied/)
    await expect(como(null, 'select minha_situacao()')).rejects.toThrow(/permission denied/)
  })
  it('preço global do admin aparece para todos e só o admin edita', async () => {
    await como(ADM, `insert into price_table (descricao, preco, global) values ('Global', 10, true)`)
    expect(await como(ANA, 'select descricao from price_table')).toHaveLength(1)
    expect(await como(ANA, `update price_table set preco = 1 returning id`)).toEqual([])
    expect(await como(ANA, `delete from price_table returning id`)).toEqual([])
  })
})

describe('teste, vencimento e bloqueio', () => {
  it('o teste de 7 dias só começa com o e-mail confirmado', async () => {
    const id = '00000000-0000-0000-0000-00000000000c'
    await raiz(`insert into auth.users values ($1, 'c@x.com', '{"tipo":"hacker"}', null)`, [id])
    expect((await situacao(id)).acesso).toBe(false)
    await raiz('update auth.users set email_confirmed_at = now() where id = $1', [id])
    expect(await situacao(id)).toMatchObject({ acesso: true, situacao: 'trial', dias: 7 })
  })
  it('vencido bloqueia leitura e escrita, mas não apaga nada', async () => {
    const id = await salvar(ANA, orc())
    await vencer(ANA)
    expect(await como(ANA, 'select * from budgets')).toEqual([])
    await expect(salvar(ANA, orc(), id)).rejects.toThrow(/Acesso bloqueado/)
    await expect(como(ANA, `insert into clients (nome) values ('x')`)).rejects.toThrow(/row-level security/)
    expect(await situacao(ANA)).toMatchObject({ acesso: false, situacao: 'expired', orcamentos: 1 })
    await como(ADM, 'select admin_liberar_dias($1, 10)', [ANA])
    expect(await como(ANA, 'select id from budgets')).toEqual([{ id }])
  })
  it('suspender bloqueia mesmo dentro do prazo e liberar devolve o acesso', async () => {
    await como(ADM, `select admin_definir_status($1, 'suspenso')`, [ANA])
    expect(await situacao(ANA)).toMatchObject({ acesso: false, situacao: 'suspended' })
    await como(ADM, `select admin_definir_status($1, 'ativo')`, [ANA])
    expect((await situacao(ANA)).acesso).toBe(true)
  })
  it('avisa a 5, 3 e 1 dia, sem repetir, e quando vence', async () => {
    const titulos: string[] = []
    for (const dias of [6, 5, 4, 3, 2, 1, -1]) {
      await raiz(`update subscriptions set vencimento = private.fim_do_dia(private.hoje() + $2::int) where user_id = $1`, [ANA, dias])
      await raiz('select gerar_avisos()'); await raiz('select gerar_avisos()')
      titulos.push(String((await raiz('select count(*)::int n from notifications where user_id = $1', [ANA]))[0].n))
      await raiz('delete from notifications')
    }
    expect(titulos).toEqual(['0', '1', '1', '1', '1', '1', '1'])
  })
})

describe('Asaas', () => {
  const SUB = '10000000-0000-0000-0000-000000000001'
  let n = 0
  const evento = async (event: string, pay: object, quando = '2026-12-28 10:00:00', id = `evt_${++n}`) =>
    (await raiz('select processar_evento_asaas($1) r', [JSON.stringify({
      id, event, dateCreated: quando,
      payment: { id: 'pay_1', subscription: 'sub_1', externalReference: SUB, value: 49.9, billingType: 'PIX', status: 'PENDING', dueDate: hoje, ...pay },
    })]))[0].r
  let hoje = ''
  const pago = () => ({ status: 'RECEIVED', clientPaymentDate: hoje })
  beforeEach(async () => {
    hoje = (await raiz('select private.hoje()::text h'))[0].h
    await vencer(ANA)
    await raiz(`insert into subscriptions (id, user_id, plan_id, periodo, valor) values ($1, $2, 'mensal', 'mensal', 49.9)`, [SUB, ANA])
  })
  const venc = async () => (await raiz(`select status, asaas_id, (vencimento at time zone 'America/Sao_Paulo')::date = (private.hoje() + interval '1 month')::date as certo, vencimento from subscriptions where id = $1`, [SUB]))[0]

  it('pagamento libera na hora por um mês', async () => {
    expect(await evento('PAYMENT_CREATED', {})).toBe('pendente')
    expect((await situacao(ANA)).acesso).toBe(false)
    expect(await evento('PAYMENT_RECEIVED', pago())).toBe('pago')
    expect(await venc()).toMatchObject({ status: 'active', asaas_id: 'sub_1', certo: true })
    expect(await situacao(ANA)).toMatchObject({ acesso: true, situacao: 'active', plano: 'Mensal' })
  })
  it('evento repetido, confirmado e recebido não somam prazo duas vezes', async () => {
    await evento('PAYMENT_CONFIRMED', { ...pago(), status: 'CONFIRMED' }, undefined, 'evt_x')
    expect(await evento('PAYMENT_CONFIRMED', pago(), undefined, 'evt_x')).toBe('duplicado')
    await evento('PAYMENT_RECEIVED', pago(), '2026-12-29 10:00:00')
    expect((await venc()).certo).toBe(true)
    expect(await raiz(`select * from notifications where chave like 'pago%'`)).toHaveLength(1)
  })
  it('evento antigo que chega atrasado é descartado', async () => {
    await evento('PAYMENT_RECEIVED', pago(), '2026-12-28 12:00:00')
    expect(await evento('PAYMENT_OVERDUE', { status: 'OVERDUE' }, '2026-12-28 11:00:00')).toBe('fora de ordem')
    expect((await venc()).status).toBe('active')
  })
  it('estorno retira o acesso que o pagamento deu', async () => {
    await evento('PAYMENT_RECEIVED', pago())
    await evento('PAYMENT_REFUNDED', { ...pago(), status: 'REFUNDED' }, '2026-12-28 13:00:00')
    expect((await situacao(ANA)).acesso).toBe(false)
  })
  it('atraso marca overdue e cancelar mantém o acesso até o fim do período pago', async () => {
    await evento('PAYMENT_RECEIVED', pago())
    await evento('PAYMENT_OVERDUE', { id: 'pay_2', status: 'OVERDUE' })
    expect((await venc()).status).toBe('overdue')
    await raiz('select processar_evento_asaas($1)', [JSON.stringify({ id: 'evt_c', event: 'SUBSCRIPTION_DELETED', subscription: { id: 'sub_1' } })])
    expect(await situacao(ANA)).toMatchObject({ acesso: true, situacao: 'canceled' })
  })
  it('ignora cobranças que não são do sistema', async () => {
    expect(await evento('PAYMENT_RECEIVED', { subscription: 'sub_outra', externalReference: null })).toBe('ignorado')
    expect(await evento('PAYMENT_RECEIVED', { subscription: null, externalReference: 'NF 123' })).toBe('ignorado')
  })
  it('receita e filtros do painel administrativo', async () => {
    await evento('PAYMENT_RECEIVED', pago())
    const [{ r }] = await como(ADM, 'select admin_resumo() r')
    expect(r).toMatchObject({ usuarios: 2, ativos: 2, teste: 1, vencidos: 0 })
    expect(r.receita.at(-1).valor).toBe(49.9)
    expect(await como(ADM, `select nome, pago from admin_usuarios('ana', 'ativos')`)).toEqual([{ nome: 'Ana', pago: '49.90' }])
  })
})
