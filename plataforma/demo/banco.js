// PostgreSQL de verdade no navegador (PGlite), com as mesmas migrações do Supabase.
// Cada consulta roda com o papel e o usuário da sessão, então as regras de acesso valem aqui também.
import { PGlite } from '@electric-sql/pglite'
import migracao from '../supabase/migrations/20261229000001_inicial.sql?raw'
import treinamento from '../supabase/migrations/20261230000001_treinamento.sql?raw'
import { CONTAS, exemplos } from './exemplos.js'

const NOME = 'construorca-teste-1', SESSAO = 'construorca-teste.sessao'
let db
export const sessao = { get id() { return localStorage.getItem(SESSAO) }, set id(v) { v ? localStorage.setItem(SESSAO, v) : localStorage.removeItem(SESSAO) } }
export const raiz = async (sql, p = []) => (await db.query(sql, p)).rows

async function comSessao(papel, sql, p) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [papel === 'service_role' ? '' : sessao.id ?? ''])
    await tx.exec(`set local role ${papel === 'service_role' ? papel : sessao.id ? 'authenticated' : 'anon'}`)
    return (await tx.query(sql, p)).rows
  })
}

async function baixar(f) {
  const r = await fetch(`./assets/${f}.gz`)
  if (!r.ok) throw new Error(`${f}: ${r.status}`)
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

export async function abrir() {
  // Navegação privada pode não ter IndexedDB: aí tudo fica só na memória.
  const [w, i, d] = await Promise.all(['pglite.wasm', 'initdb.wasm', 'pglite.data'].map(baixar))
  const o = { pgliteWasmModule: await WebAssembly.compile(w), initdbWasmModule: await WebAssembly.compile(i), fsBundle: new Blob([d]) }
  try { db = await PGlite.create('idb://' + NOME, { ...o, relaxedDurability: true }) } catch { db = await PGlite.create(o) }
  const [{ pronto }] = await raiz(`select to_regclass('public.app_dados') is not null pronto`)
  if (!pronto) await db.transaction(async (tx) => {
    await tx.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; grant usage on schema auth to anon, authenticated, service_role;
      create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb, email_confirmed_at timestamptz, senha text);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`)
    await tx.exec(migracao)
    await exemplos(tx)
  })
  else await quinzeDias()
  const [{ videos }] = await raiz(`select to_regclass('public.training_videos') is not null videos`)
  if (!videos) await db.transaction((tx) => tx.exec(treinamento)) // também para quem já tinha aberto a versão de teste antes
  if (sessao.id && !(await raiz('select 1 from auth.users where id = $1', [sessao.id])).length) sessao.id = null
}
// Quem abriu a versão de teste quando a degustação era de 30 dias passa para 15, sem perder os dados.
async function quinzeDias() {
  const [{ antigo }] = await raiz(`select prosrc like '%30 days%' antigo from pg_proc where proname = 'sincronizar_usuario'`)
  if (!antigo) return
  const fn = migracao.match(/create function private\.sincronizar_usuario[\s\S]*?end \$\$;/)[0].replace('create function', 'create or replace function')
  const [, anual] = migracao.match(/\('anual'.*'([^']+)'\)/)
  await db.transaction(async (tx) => {
    await tx.exec(fn)
    await tx.query(`update plans set descricao = $1 where slug = 'anual'`, [anual])
    await tx.exec(`update subscriptions set vencimento = least(vencimento, inicio + interval '15 days') where status = 'trial'`)
  })
}
export async function reiniciar() {
  sessao.id = null
  await db.close()
  await new Promise((r) => { const q = indexedDB.deleteDatabase('/pglite/' + NOME); q.onsuccess = q.onerror = q.onblocked = r })
  location.hash = '/login'; location.reload()
}

// ------------------------------------------------------------- senhas: só ficam neste navegador, com PBKDF2
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
export async function embaralhar(senha, sal = hex(crypto.getRandomValues(new Uint8Array(16)))) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits'])
  return sal + ':' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 300000 }, k, 256))
}
export const confere = async (senha, guardada) => Boolean(guardada) && (await embaralhar(senha, guardada.split(':')[0])) === guardada
export { CONTAS }

// ------------------------------------------------------------- a parte do cliente Supabase que as telas usam
const nome = (c) => { if (!/^[a-z_]+$/.test(c)) throw new Error('coluna ' + c); return `"${c}"` }
class Consulta {
  constructor(papel, t) { this.papel = papel; this.t = nome(t); this.w = []; this.o = []; this.p = []; this.cols = '*' }
  v(x) { this.p.push(x !== null && typeof x === 'object' ? JSON.stringify(x) : x); return '$' + this.p.length }
  select(c = '*', { count } = {}) {
    this.conta = count; this.volta = true
    this.junto = [...c.matchAll(/(?:(\w+):)?(\w+)\(([^)]*)\)/g)].map((m) => ({ nome: m[1] ?? m[2], t: m[2], cols: m[3] }))
    this.cols = c.replace(/(?:\w+:)?\w+\([^)]*\)/g, '').split(',').map((x) => x.trim()).filter(Boolean)
      .map((x) => { if (x === '*') return x; const [a, b] = x.split(':'); return b ? `${nome(b)} as ${nome(a)}` : nome(x) }).join(', ') || '*'
    return this
  }
  insert(d) { this.op = 'insert'; this.d = d; return this }
  upsert(d, o) { this.ignora = o?.ignoreDuplicates; return this.insert(d) }
  update(d) { this.op = 'update'; this.d = d; return this }
  delete() { this.op = 'delete'; return this }
  f(sql) { this.w.push(sql); return this }
  eq(c, x) { return this.f(`${nome(c)} = ${this.v(x)}`) }
  neq(c, x) { return this.f(`${nome(c)} <> ${this.v(x)}`) }
  ilike(c, x) { return this.f(`${nome(c)} ilike ${this.v(x)}`) }
  or(e) { return this.f('(' + e.split(',').map((x) => { const [c, p] = x.split('.ilike.'); return `${nome(c)} ilike ${this.v(p)}` }).join(' or ') + ')') }
  order(c, { ascending = true, referencedTable } = {}) { if (!referencedTable) this.o.push(nome(c) + (ascending ? '' : ' desc')); return this }
  limit(n) { return this.range(0, n - 1) }
  range(a, b) { this.lim = ` limit ${b - a + 1} offset ${a}`; return this }
  single() { this.um = 'um'; return this }
  maybeSingle() { this.um = 'talvez'; return this }
  async rodar() {
    const onde = this.w.length ? ' where ' + this.w.join(' and ') : ''
    const ks = Object.keys(this.d ?? {}), volta = this.volta ? ` returning ${this.cols}` : ''
    let sql
    if (this.op === 'insert') sql = `insert into ${this.t} (${ks.map(nome)}) values (${ks.map((k) => this.v(this.d[k]))})${this.ignora ? ' on conflict do nothing' : ''}${volta}`
    else if (this.op === 'update') sql = `update ${this.t} set ${ks.map((k) => `${nome(k)} = ${this.v(this.d[k])}`)}${onde}${volta}`
    else if (this.op === 'delete') sql = `delete from ${this.t}${onde}${volta}`
    else {
      const extra = (this.junto ?? []).map(({ nome: n, t, cols }) => {
        const j = t === 'budgets' ? `(select jsonb_build_array(jsonb_build_object('count', count(*))) from budgets x where x.client_id = a.id)`
          : t === 'budget_items' ? `(select coalesce(jsonb_agg(to_jsonb(x) order by ordem), '[]') from budget_items x where x.budget_id = a.id)`
            : `(select to_jsonb(x) from ${nome(t)} x where x.id = a.user_id)`
        return `, ${j} as ${nome(n)}`
      }).join('')
      sql = `select ${this.cols}${extra}${this.conta ? ', count(*) over() as "__n"' : ''} from ${this.t} a${onde}${this.o.length ? ' order by ' + this.o : ''}${this.lim ?? ''}`
    }
    try {
      const l = await comSessao(this.papel, sql, this.p), count = l[0]?.__n ?? 0
      for (const r of l) for (const k in r) r[k] = plano(r[k])
      if (this.um === 'um' && l.length !== 1) return { data: null, error: { code: 'PGRST116', message: 'Uma linha era esperada' } }
      return { data: this.um ? l[0] ?? null : l, count, error: null }
    } catch (e) { return { data: null, count: 0, error: { code: e.code, message: e.message } } }
  }
  then(a, b) { return this.rodar().then(a, b) }
}
// O Supabase devolve JSON: datas como texto.
const plano = (x) => (x instanceof Date ? (x.getTime() % 864e5 ? x.toISOString() : x.toISOString().slice(0, 10)) : x)
const TABELA = ['admin_usuarios']
function rpc(papel, fn, args = {}) {
  let faixa = ''
  const rodar = async () => {
    const ks = Object.keys(args), p = ks.map((k) => (args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]))
    const chamada = `${nome(fn)}(${ks.map((k, i) => `${nome(k)} => $${i + 1}`)})`
    try {
      const l = await comSessao(papel, TABELA.includes(fn) ? `select * from ${chamada}${faixa}` : `select ${chamada} as r`, p)
      for (const r of l) for (const k in r) r[k] = plano(r[k])
      return { data: TABELA.includes(fn) ? l : l[0].r, error: null }
    } catch (e) { return { data: null, error: { code: e.code, message: e.message } } }
  }
  return { range(a, b) { faixa = ` limit ${b - a + 1} offset ${a}`; return this }, then: (a, b) => rodar().then(a, b) }
}
export const cliente = (papel) => ({ from: (t) => new Consulta(papel, t), rpc: (f, a) => rpc(papel, f, a) })
