-- ConstruOrça: esquema inicial. Cole inteiro no SQL Editor do Supabase.
-- Segue a especificação de 28/12/2026, com estas correções de segurança:
--   * o usuário comum não consegue mudar o próprio papel, status, e-mail nem marcar preço como global;
--   * orçamento só é gravado por salvar_orcamento(), que refaz as contas no banco;
--   * o bloqueio por vencimento vale no banco, então não dá para contornar chamando a API direto;
--   * inclui o gatilho que cria o perfil e o teste de 15 dias quando o e-mail é confirmado.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create type user_role as enum ('user', 'admin');
create type user_type as enum ('engenheiro', 'arquiteto', 'construtor', 'empreiteiro');
create type sub_status as enum ('trial', 'active', 'overdue', 'canceled', 'suspended');
create type budget_status as enum ('rascunho', 'enviado', 'aprovado', 'recusado');
create type payment_status as enum ('pending', 'confirmed', 'received', 'overdue', 'refunded');

-- ---------------------------------------------------------------- tabelas

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  email text unique not null,
  telefone text not null default '' check (char_length(telefone) <= 30),
  tipo user_type not null,
  role user_role not null default 'user',
  status text not null default 'ativo' check (status in ('ativo', 'bloqueado')),
  email_confirmado boolean not null default false,
  empresa text check (char_length(empresa) <= 120),
  registro text check (char_length(registro) <= 40), -- CREA ou CAU, sai no PDF
  logo text check (char_length(logo) <= 300000 and logo ~ '^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$'), -- logo da empresa, sai no PDF
  documento text check (documento ~ '^[0-9A-Z]{11,14}$'), -- CPF ou CNPJ, exigido pelo Asaas
  termos_aceitos_em timestamptz,
  criado_em timestamptz not null default now()
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  nome text not null,
  preco numeric(12,2) not null, -- plano 'custom' é sob consulta
  periodo text not null check (periodo in ('mensal', 'anual', 'custom')),
  descricao text,
  ativo boolean not null default true
);
insert into public.plans (slug, nome, preco, periodo, descricao) values
  ('mensal', 'Mensal', 49.90, 'mensal', 'Todos os recursos, orçamentos ilimitados, nuvem, PDF e suporte'),
  ('anual', 'Anual', 497.00, 'anual', 'Tudo do mensal, com desconto sobre 12 mensalidades e prioridade no suporte'),
  ('empresa', 'Empresa', 0.00, 'custom', 'Multiusuário, painel admin, banco de preços da empresa e suporte dedicado')
on conflict (slug) do nothing;

-- Uma linha por usuário: o teste vira assinatura paga na mesma linha.
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  inicio timestamptz not null default now(),
  vencimento timestamptz not null, -- acesso liberado até este instante
  status sub_status not null default 'trial',
  asaas_customer_id text,
  asaas_subscription_id text unique,
  valor numeric(12,2) not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  telefone text check (char_length(telefone) <= 30),
  email text check (char_length(email) <= 200),
  endereco text check (char_length(endereco) <= 300),
  criado_em timestamptz not null default now()
);
create index on public.clients (user_id, nome);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  numero int not null,
  titulo text not null check (char_length(titulo) between 1 and 160),
  cliente_nome text not null default '' check (char_length(cliente_nome) <= 120),
  cliente_telefone text check (char_length(cliente_telefone) <= 30),
  endereco text check (char_length(endereco) <= 300),
  data_emissao date not null default current_date,
  observacoes text check (char_length(observacoes) <= 4000),
  subtotal numeric(14,2) not null default 0,
  bdi_percentual numeric(6,2) not null default 0 check (bdi_percentual between 0 and 999),
  bdi_valor numeric(14,2) not null default 0,
  imposto_percentual numeric(6,2) not null default 0 check (imposto_percentual between 0 and 100),
  imposto_valor numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  status budget_status not null default 'rascunho',
  pdf_url text, -- caminho do link público do PDF (/p/<código>); nulo até o usuário criar o link
  link_token uuid unique,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, numero)
);
create index on public.budgets (user_id, atualizado_em desc);
create index on public.budgets (client_id);

create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  ordem int not null,
  descricao text not null check (char_length(descricao) between 1 and 500),
  unidade text not null check (char_length(unidade) between 1 and 12),
  quantidade numeric(12,3) not null check (quantidade >= 0),
  valor_unitario numeric(12,2) not null check (valor_unitario >= 0),
  total numeric(14,2) generated always as (round(quantidade * valor_unitario, 2)) stored
);
create index on public.budget_items (budget_id, ordem);

create table public.price_table (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.profiles (id) on delete cascade,
  descricao text not null check (char_length(descricao) between 1 and 500),
  unidade text not null check (char_length(unidade) between 1 and 12),
  preco numeric(12,2) not null check (preco >= 0),
  global boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on public.price_table (user_id, descricao);
create index on public.price_table (descricao) where global;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  asaas_payment_id text unique not null,
  valor numeric(12,2) not null,
  vencimento date, -- vencimento da fatura
  data_pagamento timestamptz,
  metodo text, -- 'PIX' | 'CREDIT_CARD' | 'BOLETO'
  status payment_status not null default 'pending',
  fatura_url text,
  criado_em timestamptz not null default now()
);
create index on public.payments (user_id, criado_em desc);

create table public.webhook_events (
  event_id text primary key,
  provider text not null default 'asaas',
  event_type text not null,
  payload jsonb not null,
  resultado text,
  processed_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  tipo text not null, -- 'trial_5d' | 'trial_3d' | 'trial_1d' | 'plano_5d' | 'plano_3d' | 'plano_1d' | 'overdue' | 'payment'
  chave text not null, -- evita repetir o mesmo aviso
  titulo text not null,
  mensagem text not null,
  lido boolean not null default false,
  email_enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (user_id, chave)
);

-- Dados do aplicativo ConstruOrça (orçamentos, clientes, calculadoras, diário de obra), um registro por conta.
create table public.app_dados (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  dados jsonb not null,
  versao int not null default 1, -- detecta gravação feita em outro aparelho
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------- funções internas

create function private.hoje() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'ativo')
$$;

-- Situação de acesso de um usuário. É a única definição de "liberado" do sistema.
-- Assinatura cancelada continua valendo até o fim do período já pago.
create function private.situacao(p_user uuid)
returns table (acesso boolean, situacao text, plano text, inicio timestamptz, vencimento timestamptz)
language sql stable security definer set search_path = '' as $$
  select
    p.status = 'ativo' and p.email_confirmado
      and (p.role = 'admin' or coalesce(s.vencimento > now() and s.status in ('trial','active','canceled'), false)),
    case
      when p.status = 'bloqueado' then 'suspended'
      when s.status in ('trial','active') and s.vencimento <= now() then 'expired'
      else coalesce(s.status::text, 'expired')
    end,
    case when s.status <> 'trial' then l.nome end, s.inicio, s.vencimento
  from public.profiles p
  left join public.subscriptions s on s.user_id = p.id
  left join public.plans l on l.id = s.plan_id
  where p.id = p_user
$$;

create function private.tem_acesso() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select acesso from private.situacao(auth.uid())), false)
$$;

-- Cria o perfil junto com a conta e inicia o teste de 15 dias quando o e-mail é confirmado.
create function private.sincronizar_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if tg_op = 'INSERT' then
    insert into public.profiles (id, nome, email, telefone, tipo, email_confirmado, termos_aceitos_em)
    values (
      new.id,
      left(coalesce(nullif(trim(m->>'nome'), ''), split_part(new.email, '@', 1)), 120),
      new.email,
      left(coalesce(m->>'telefone', ''), 30),
      (case when m->>'tipo' in ('engenheiro','arquiteto','construtor','empreiteiro') then m->>'tipo' else 'construtor' end)::public.user_type,
      new.email_confirmed_at is not null,
      case when m->>'aceite_termos' = 'true' then now() end
    );
  else
    update public.profiles set email = new.email, email_confirmado = new.email_confirmed_at is not null
    where id = new.id;
  end if;

  if new.email_confirmed_at is not null then
    insert into public.subscriptions (user_id, plan_id, vencimento, status)
    select new.id, id, now() + interval '15 days', 'trial' from public.plans where slug = 'mensal'
    on conflict (user_id) do nothing;
  end if;
  return new;
end $$;

create trigger sincronizar_usuario
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function private.sincronizar_usuario();

create function private.avisar(p_user uuid, p_tipo text, p_ref text, p_titulo text, p_mensagem text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, tipo, chave, titulo, mensagem)
  values (p_user, p_tipo, p_tipo || ':' || p_ref, p_titulo, p_mensagem)
  on conflict (user_id, chave) do nothing
$$;

create function private.exigir_acesso() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.tem_acesso() then
    raise exception 'Acesso bloqueado' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function private.exigir_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Somente administradores' using errcode = '42501';
  end if;
end $$;

create function private.proximo_numero(p_user uuid) returns int
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('budget:' || p_user::text, 0));
  return (select coalesce(max(numero), 0) + 1 from public.budgets where user_id = p_user);
end $$;

-- ---------------------------------------------------------------- funções do usuário

create function public.minha_situacao() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'nome', p.nome, 'email', p.email, 'admin', public.is_admin(),
    'acesso', s.acesso, 'situacao', s.situacao, 'plano', s.plano,
    'inicio', s.inicio, 'vencimento', s.vencimento,
    'dias', (s.vencimento at time zone 'America/Sao_Paulo')::date - private.hoje(),
    'orcamentos', (select count(*) from public.budgets b where b.user_id = p.id),
    'avisos', (select count(*) from public.notifications n where n.user_id = p.id and not n.lido))
  from public.profiles p cross join lateral private.situacao(p.id) s
  where p.id = auth.uid()
$$;

-- Grava orçamento e itens de uma vez. Os totais são sempre calculados aqui:
-- subtotal = soma dos itens; BDI sobre o subtotal; imposto sobre (subtotal + BDI).
create function public.salvar_orcamento(p_id uuid, p_dados jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.exigir_acesso();
  v_id uuid := p_id;
  v_client uuid := nullif(p_dados->>'client_id', '')::uuid;
  v_itens jsonb := coalesce(p_dados->'itens', '[]'::jsonb);
begin
  if jsonb_array_length(v_itens) > 1000 then
    raise exception 'Limite de 1000 itens por orçamento' using errcode = '22023';
  end if;
  if v_client is not null and not exists
     (select 1 from public.clients where id = v_client and user_id = v_user) then
    raise exception 'Cliente não encontrado' using errcode = '42501';
  end if;

  if v_id is null then
    insert into public.budgets (user_id, numero, titulo, data_emissao)
    values (v_user, private.proximo_numero(v_user), trim(p_dados->>'titulo'), (p_dados->>'data_emissao')::date)
    returning id into v_id;
  else
    perform 1 from public.budgets where id = v_id and user_id = v_user for update;
    if not found then
      raise exception 'Orçamento não encontrado' using errcode = '42501';
    end if;
  end if;

  delete from public.budget_items where budget_id = v_id;
  insert into public.budget_items (budget_id, user_id, ordem, descricao, unidade, quantidade, valor_unitario)
  select v_id, v_user, i.ord, trim(i.v->>'descricao'), coalesce(nullif(trim(i.v->>'unidade'), ''), 'un'),
         (i.v->>'quantidade')::numeric, (i.v->>'valor_unitario')::numeric
  from jsonb_array_elements(v_itens) with ordinality as i(v, ord);

  update public.budgets b set
    client_id = v_client,
    titulo = trim(p_dados->>'titulo'),
    cliente_nome = coalesce(trim(p_dados->>'cliente_nome'), ''),
    cliente_telefone = nullif(trim(p_dados->>'cliente_telefone'), ''),
    endereco = nullif(trim(p_dados->>'endereco'), ''),
    data_emissao = (p_dados->>'data_emissao')::date,
    observacoes = nullif(trim(p_dados->>'observacoes'), ''),
    status = coalesce((p_dados->>'status')::public.budget_status, b.status),
    bdi_percentual = c.bdi, imposto_percentual = c.imposto, subtotal = c.subtotal,
    bdi_valor = c.v_bdi, imposto_valor = c.v_imposto,
    total = c.subtotal + c.v_bdi + c.v_imposto,
    atualizado_em = now()
  from (
    select a.*, round((a.subtotal + a.v_bdi) * a.imposto / 100, 2) as v_imposto
    from (
      select t.*, round(t.subtotal * t.bdi / 100, 2) as v_bdi
      from (
        select coalesce((select sum(total) from public.budget_items where budget_id = v_id), 0) as subtotal,
               coalesce(p_dados->>'bdi_percentual', '0')::numeric(6,2) as bdi,
               coalesce(p_dados->>'imposto_percentual', '0')::numeric(6,2) as imposto
      ) t
    ) a
  ) c
  where b.id = v_id;
  return v_id;
end $$;

create function public.duplicar_orcamento(p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.exigir_acesso();
  v_id uuid;
begin
  insert into public.budgets (user_id, client_id, numero, titulo, cliente_nome, cliente_telefone, endereco, data_emissao,
    observacoes, bdi_percentual, imposto_percentual, subtotal, bdi_valor, imposto_valor, total)
  select user_id, client_id, private.proximo_numero(v_user), left(titulo, 151) || ' (cópia)', cliente_nome, cliente_telefone,
    endereco, private.hoje(), observacoes, bdi_percentual, imposto_percentual, subtotal, bdi_valor, imposto_valor, total
  from public.budgets where id = p_id and user_id = v_user
  returning id into v_id;
  if v_id is null then
    raise exception 'Orçamento não encontrado' using errcode = '42501';
  end if;
  insert into public.budget_items (budget_id, user_id, ordem, descricao, unidade, quantidade, valor_unitario)
  select v_id, v_user, ordem, descricao, unidade, quantidade, valor_unitario
  from public.budget_items where budget_id = p_id;
  return v_id;
end $$;

-- Liga ou desliga o link público do PDF.
create function public.compartilhar_orcamento(p_id uuid, p_ativo boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.exigir_acesso();
  v_token uuid;
begin
  update public.budgets b set link_token = n.token, pdf_url = '/p/' || n.token,
    status = case when p_ativo and status = 'rascunho' then 'enviado' else status end
  from (select case when p_ativo then coalesce(link_token, gen_random_uuid()) end as token
        from public.budgets where id = p_id) n
  where b.id = p_id and b.user_id = v_user
  returning b.link_token into v_token;
  if not found then
    raise exception 'Orçamento não encontrado' using errcode = '42501';
  end if;
  return v_token;
end $$;

-- Grava os dados do aplicativo. p_versao é a última versão que a tela conhece (0 = primeira gravação).
create function public.salvar_app(p_dados jsonb, p_versao int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.exigir_acesso();
  v_nova int;
begin
  if jsonb_typeof(p_dados) is distinct from 'object' or octet_length(p_dados::text) > 20000000 then
    raise exception 'Dados inválidos ou acima de 20 MB' using errcode = '22023';
  end if;
  if p_versao = 0 then
    insert into public.app_dados (user_id, dados) values (v_user, p_dados)
    on conflict (user_id) do nothing returning versao into v_nova;
  else
    update public.app_dados set dados = p_dados, versao = versao + 1, atualizado_em = now()
    where user_id = v_user and versao = p_versao returning versao into v_nova;
  end if;
  if v_nova is null then
    raise exception 'Alterado em outro aparelho' using errcode = 'PT409';
  end if;
  return v_nova;
end $$;

-- ---------------------------------------------------------------- funções do servidor (service_role)

-- Webhook do Asaas. O externalReference das cobranças é '<id da assinatura>:<plano>'.
create function public.processar_evento_asaas(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_evento text := p->>'event';
  v_pag jsonb := p->'payment';
  v_ref text := coalesce(v_pag->>'externalReference', '');
  v_sub public.subscriptions;
  v_plano public.plans;
  v_antes public.payment_status;
  v_atual boolean;
  v_res text := 'ignorado';
begin
  insert into public.webhook_events (event_id, event_type, payload) values (p->>'id', v_evento, p)
  on conflict do nothing;
  if not found then return 'duplicado'; end if;

  if v_evento in ('SUBSCRIPTION_DELETED', 'SUBSCRIPTION_INACTIVATED') then
    update public.subscriptions set status = 'canceled', asaas_subscription_id = null, atualizado_em = now()
    where asaas_subscription_id = p->'subscription'->>'id';
    if found then v_res := 'cancelado'; end if;

  elsif jsonb_typeof(v_pag) = 'object' then
    select * into v_sub from public.subscriptions
    where asaas_subscription_id = v_pag->>'subscription' or id::text = split_part(v_ref, ':', 1)
    limit 1 for update;

    if found then -- a conta do Asaas pode ter cobranças que não são deste sistema
      -- Fatura de uma assinatura antiga, trocada depois, não mexe na atual.
      v_atual := v_sub.asaas_subscription_id is null or v_sub.asaas_subscription_id = v_pag->>'subscription';
      select status into v_antes from public.payments where asaas_payment_id = v_pag->>'id';

      if v_evento in ('PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED') then
        -- Confirmado e recebido são dois eventos do mesmo pagamento: só o primeiro soma prazo.
        if v_antes in ('received', 'refunded') then
          v_res := 'já aplicado';
        else
          select * into strict v_plano from public.plans
            where slug = nullif(split_part(v_ref, ':', 2), '') or (split_part(v_ref, ':', 2) = '' and id = v_sub.plan_id);
          insert into public.payments (user_id, subscription_id, asaas_payment_id, valor, vencimento, data_pagamento, metodo, status, fatura_url)
          values (v_sub.user_id, v_sub.id, v_pag->>'id', (v_pag->>'value')::numeric, (v_pag->>'dueDate')::date, now(),
            v_pag->>'billingType', 'received', v_pag->>'invoiceUrl')
          on conflict (asaas_payment_id) do update set
            status = 'received', data_pagamento = now(), valor = excluded.valor, metodo = excluded.metodo;
          update public.subscriptions set
            status = 'active', plan_id = v_plano.id, valor = (v_pag->>'value')::numeric,
            inicio = case when v_sub.status = 'active' then inicio else now() end,
            vencimento = greatest(vencimento, now())
              + case v_plano.periodo when 'anual' then interval '365 days' else interval '30 days' end,
            atualizado_em = now()
          where id = v_sub.id;
          perform private.avisar(v_sub.user_id, 'payment', v_pag->>'id', 'Pagamento confirmado',
            'Recebemos seu pagamento e seu acesso ao ConstruOrça está liberado.');
          v_res := 'pago';
        end if;

      elsif v_evento = 'PAYMENT_OVERDUE' then
        if v_antes in ('received', 'refunded') then
          v_res := 'fora de ordem';
        else
          insert into public.payments (user_id, subscription_id, asaas_payment_id, valor, vencimento, metodo, status, fatura_url)
          values (v_sub.user_id, v_sub.id, v_pag->>'id', (v_pag->>'value')::numeric, (v_pag->>'dueDate')::date,
            v_pag->>'billingType', 'overdue', v_pag->>'invoiceUrl')
          on conflict (asaas_payment_id) do update set status = 'overdue';
          if v_atual then
            update public.subscriptions set status = 'overdue', atualizado_em = now() where id = v_sub.id;
            perform private.avisar(v_sub.user_id, 'overdue', v_pag->>'id', 'Pagamento em atraso',
              'Sua fatura venceu e o acesso foi bloqueado. Pague em Minha assinatura para voltar a usar. Seus dados continuam salvos.');
          end if;
          v_res := 'vencido';
        end if;

      elsif v_evento = 'PAYMENT_REFUNDED' then
        insert into public.payments (user_id, subscription_id, asaas_payment_id, valor, vencimento, metodo, status, fatura_url)
        values (v_sub.user_id, v_sub.id, v_pag->>'id', (v_pag->>'value')::numeric, (v_pag->>'dueDate')::date,
          v_pag->>'billingType', 'refunded', v_pag->>'invoiceUrl')
        on conflict (asaas_payment_id) do update set status = 'refunded';
        -- O dinheiro voltou, então o acesso termina agora.
        update public.subscriptions set status = 'canceled', vencimento = least(vencimento, now()), atualizado_em = now()
        where id = v_sub.id;
        v_res := 'estornado';

      elsif v_evento = 'PAYMENT_DELETED' then
        delete from public.payments where asaas_payment_id = v_pag->>'id' and status in ('pending', 'overdue');
        v_res := 'removido';

      elsif v_evento in ('PAYMENT_CREATED', 'PAYMENT_UPDATED') then
        insert into public.payments as g (user_id, subscription_id, asaas_payment_id, valor, vencimento, metodo, fatura_url)
        values (v_sub.user_id, v_sub.id, v_pag->>'id', (v_pag->>'value')::numeric, (v_pag->>'dueDate')::date,
          v_pag->>'billingType', v_pag->>'invoiceUrl')
        on conflict (asaas_payment_id) do update set
          valor = excluded.valor, vencimento = excluded.vencimento, metodo = excluded.metodo, fatura_url = excluded.fatura_url
        where g.status = 'pending';
        v_res := 'pendente';
      end if;
    end if;
  end if;

  update public.webhook_events set resultado = v_res where event_id = p->>'id';
  return v_res;
end $$;

-- Encerra aqui a assinatura que o servidor já encerrou no Asaas. Quem nunca pagou volta ao teste.
create function public.encerrar_assinatura(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.payments where user_id = p_user and status in ('pending', 'overdue');
  update public.subscriptions s set asaas_subscription_id = null, atualizado_em = now(),
    status = case when exists (select 1 from public.payments g where g.user_id = p_user and g.status = 'received')
      then 'canceled'::public.sub_status when s.status = 'overdue' then 'trial' else s.status end
  where s.user_id = p_user;
end $$;

-- Roda uma vez por dia. Avisa a 5, 3 e 1 dia e no dia do vencimento, sem repetir.
-- Se a rotina falhar em um dia, o aviso sai na execução seguinte.
create function public.gerar_avisos() returns int
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_marco int;
  v_n int := 0;
begin
  for r in
    select p.id, s.status, s.vencimento,
           (s.vencimento at time zone 'America/Sao_Paulo')::date - private.hoje() as dias
    from public.profiles p join public.subscriptions s on s.user_id = p.id
    where p.status = 'ativo' and p.role <> 'admin' and s.status in ('trial', 'active', 'canceled')
      and s.vencimento between now() - interval '3 days' and now() + interval '6 days'
  loop
    if r.dias <= 0 then
      perform private.avisar(r.id, 'overdue', r.vencimento::date::text,
        case when r.vencimento > now() then 'Seu acesso vence hoje' else 'Seu acesso venceu' end,
        'Sem renovação, a criação de orçamentos e os PDFs ficam bloqueados. Seus dados continuam salvos. Renove em Minha assinatura.');
      v_n := v_n + 1;
    elsif r.dias <= 5 then
      v_marco := case when r.dias <= 1 then 1 when r.dias <= 3 then 3 else 5 end;
      perform private.avisar(r.id, case when r.status = 'trial' then 'trial_' else 'plano_' end || v_marco || 'd', r.vencimento::date::text,
        case when r.status = 'trial' then 'Seu teste está acabando' else 'Sua assinatura está perto de vencer' end,
        case when r.status = 'trial' then 'Seu teste grátis' else 'Seu acesso ao ConstruOrça' end
          || case r.dias when 1 then ' termina amanhã.' else ' termina em ' || r.dias || ' dias.' end
          || ' Veja em Minha assinatura como continuar usando.');
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end $$;

-- ---------------------------------------------------------------- funções do administrador

create function public.admin_usuarios(p_busca text default '', p_filtro text default 'todos')
returns table (id uuid, nome text, email text, telefone text, tipo text, criado_em timestamptz,
  situacao text, acesso boolean, plano text, vencimento timestamptz, dias int, orcamentos bigint, pago numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.exigir_admin();
  return query
  select * from (
    select p.id, p.nome, p.email, p.telefone, p.tipo::text, p.criado_em, s.situacao, s.acesso, s.plano, s.vencimento,
      (s.vencimento at time zone 'America/Sao_Paulo')::date - private.hoje() as dias,
      (select count(*) from public.budgets b where b.user_id = p.id),
      (select coalesce(sum(g.valor), 0) from public.payments g where g.user_id = p.id and g.status = 'received')
    from public.profiles p cross join lateral private.situacao(p.id) s
    where p.role <> 'admin'
  ) t
  where (p_busca = '' or t.nome ilike '%' || p_busca || '%' or t.email ilike '%' || p_busca || '%')
    and case p_filtro
      when 'teste' then t.acesso and t.situacao = 'trial'
      when 'ativos' then t.acesso
      when 'vencendo' then t.acesso and t.dias <= 7
      when 'vencidos' then not t.acesso and t.situacao <> 'suspended'
      when 'suspensos' then t.situacao = 'suspended'
      else true end
  order by t.criado_em desc;
end $$;

create function public.admin_resumo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.exigir_admin();
  return (
    with t as (select * from public.admin_usuarios())
    select jsonb_build_object(
      'usuarios', count(*),
      'teste', count(*) filter (where acesso and situacao = 'trial'),
      'ativos', count(*) filter (where acesso),
      'vencendo', count(*) filter (where acesso and dias <= 7),
      'vencidos', count(*) filter (where not acesso and situacao <> 'suspended'),
      'suspensos', count(*) filter (where situacao = 'suspended'),
      'receita', (select coalesce(jsonb_agg(jsonb_build_object('mes', to_char(m, 'YYYY-MM'), 'valor',
          (select coalesce(sum(valor), 0) from public.payments where status = 'received'
            and data_pagamento at time zone 'America/Sao_Paulo' >= m
            and data_pagamento at time zone 'America/Sao_Paulo' < m + interval '1 month')) order by m), '[]'::jsonb)
        from generate_series(date_trunc('month', private.hoje()::timestamp) - interval '5 months',
          date_trunc('month', private.hoje()::timestamp), interval '1 month') m))
    from t);
end $$;

create function public.admin_definir_status(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.exigir_admin();
  update public.profiles set status = p_status where id = p_user and role <> 'admin';
end $$;

-- Liberação manual: soma dias ao acesso atual, sem cobrança.
create function public.admin_liberar_dias(p_user uuid, p_dias int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.exigir_admin();
  if p_dias is null or p_dias not between 1 and 366 then
    raise exception 'Informe de 1 a 366 dias' using errcode = '22023';
  end if;
  update public.subscriptions set vencimento = greatest(vencimento, now()) + make_interval(days => p_dias),
    status = case when status = 'trial' then status else 'active' end, atualizado_em = now()
  where user_id = p_user;
end $$;

-- ---------------------------------------------------------------- permissões

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant execute on function private.tem_acesso(), public.is_admin() to authenticated;

grant select on public.plans to anon, authenticated;
grant select on public.profiles, public.subscriptions, public.payments, public.notifications,
  public.budgets, public.budget_items, public.clients, public.price_table, public.app_dados to authenticated;
grant update (nome, telefone, tipo, empresa, registro, logo) on public.profiles to authenticated;
grant update (lido) on public.notifications to authenticated;
grant delete on public.budgets, public.clients, public.price_table to authenticated;
grant insert (nome, telefone, email, endereco), update (nome, telefone, email, endereco) on public.clients to authenticated;
grant insert (descricao, unidade, preco, global), update (descricao, unidade, preco, global) on public.price_table to authenticated;

grant execute on function public.minha_situacao(), public.salvar_orcamento(uuid, jsonb),
  public.duplicar_orcamento(uuid), public.compartilhar_orcamento(uuid, boolean), public.salvar_app(jsonb, int),
  public.admin_usuarios(text, text), public.admin_resumo(),
  public.admin_definir_status(uuid, text), public.admin_liberar_dias(uuid, int) to authenticated;
grant execute on function public.processar_evento_asaas(jsonb), public.gerar_avisos(), public.encerrar_assinatura(uuid) to service_role;

alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.clients enable row level security;
alter table public.budgets enable row level security;
alter table public.budget_items enable row level security;
alter table public.price_table enable row level security;
alter table public.notifications enable row level security;
alter table public.app_dados enable row level security;
alter table public.webhook_events enable row level security; -- sem políticas: só service_role

-- Leitura: cada um vê só o que é seu, mesmo com o acesso vencido. O admin vê os números pelas funções admin_*.
create policy "planos ativos" on public.plans for select using (ativo);
create policy "ler próprio perfil" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "ler própria assinatura" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "ler próprios pagamentos" on public.payments for select to authenticated using (user_id = (select auth.uid()));
create policy "ler próprios avisos" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "ler próprios clientes" on public.clients for select to authenticated using (user_id = (select auth.uid()));
create policy "ler próprios orçamentos" on public.budgets for select to authenticated using (user_id = (select auth.uid()));
create policy "ler próprios itens" on public.budget_items for select to authenticated using (user_id = (select auth.uid()));
create policy "ler preços" on public.price_table for select to authenticated using (global or user_id = (select auth.uid()));
create policy "ler próprio app" on public.app_dados for select to authenticated using (user_id = (select auth.uid()));

create policy "editar próprio perfil" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "marcar avisos" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Escrita: só com teste ou assinatura em dia.
create policy "criar clientes" on public.clients for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.tem_acesso()));
create policy "editar clientes" on public.clients for update to authenticated
  using (user_id = (select auth.uid()) and (select private.tem_acesso())) with check (user_id = (select auth.uid()));
create policy "excluir clientes" on public.clients for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.tem_acesso()));
create policy "excluir orçamentos" on public.budgets for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.tem_acesso()));
create policy "criar preços" on public.price_table for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.tem_acesso()) and (not global or (select public.is_admin())));
create policy "editar preços" on public.price_table for update to authenticated
  using ((user_id = (select auth.uid()) or (global and (select public.is_admin()))) and (select private.tem_acesso()))
  with check ((user_id = (select auth.uid()) or (global and (select public.is_admin()))) and (not global or (select public.is_admin())));
create policy "excluir preços" on public.price_table for delete to authenticated
  using ((user_id = (select auth.uid()) or (global and (select public.is_admin()))) and (select private.tem_acesso()));
