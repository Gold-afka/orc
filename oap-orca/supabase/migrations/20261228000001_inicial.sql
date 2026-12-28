-- OAP Orça: esquema inicial.
-- Todas as regras de acesso ficam aqui, no banco. O front-end só mostra o resultado.
-- A senha (criptografada) fica em auth.users, administrada pelo Supabase Auth.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------- tabelas

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  email text not null unique,
  telefone text check (char_length(telefone) <= 30),
  tipo text not null default 'outro'
    check (tipo in ('engenheiro','arquiteto','tecnico','empreiteiro','autonomo','escritorio','construtora','outro')),
  empresa text check (char_length(empresa) <= 120),
  registro text check (char_length(registro) <= 40), -- CREA, CAU ou CFT, sai no PDF
  documento text check (documento ~ '^[0-9A-Z]{11,14}$'), -- CPF ou CNPJ, exigido pelo Asaas
  papel text not null default 'usuario' check (papel in ('usuario','admin')),
  status text not null default 'ativo' check (status in ('ativo','suspenso')),
  email_confirmado boolean not null default false,
  termos_aceitos_em timestamptz,
  asaas_customer_id text unique,
  criado_em timestamptz not null default now()
);

create table public.plans (
  id text primary key,
  nome text not null,
  preco numeric(10,2), -- nulo = sob consulta
  periodo text check (periodo in ('mensal','anual')),
  descricao text,
  ativo boolean not null default true,
  ordem int not null default 0
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  plan_id text references public.plans (id),
  periodo text check (periodo in ('mensal','anual')),
  inicio timestamptz,
  vencimento timestamptz, -- acesso liberado até este instante
  status text not null default 'pending'
    check (status in ('pending','trial','active','overdue','canceled','expired')),
  asaas_id text unique,
  valor numeric(10,2) not null default 0,
  criado_em timestamptz not null default now()
);
create index on public.subscriptions (user_id, vencimento desc);
-- No máximo uma assinatura paga em aberto por usuário: impede cobrança dupla em cliques repetidos.
create unique index uma_assinatura_aberta on public.subscriptions (user_id)
  where plan_id is not null and status <> 'canceled';

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete set null,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  valor numeric(10,2) not null,
  vencimento date not null,
  data date, -- dia em que foi pago
  metodo text,
  status text not null check (status in ('pendente','pago','vencido','estornado','cancelado')),
  asaas_id text not null unique,
  fatura_url text,
  evento_em timestamp, -- hora do último evento aplicado, para descartar eventos fora de ordem
  criado_em timestamptz not null default now()
);
create index on public.payments (user_id, vencimento desc);
create index on public.payments (subscription_id);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  telefone text check (char_length(telefone) <= 30),
  email text check (char_length(email) <= 200),
  endereco text check (char_length(endereco) <= 300),
  criado_em timestamptz not null default now()
);
create index on public.clients (user_id, nome);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  numero int not null,
  titulo text not null check (char_length(titulo) between 1 and 160),
  cliente text check (char_length(cliente) <= 120),
  telefone text check (char_length(telefone) <= 30),
  endereco text check (char_length(endereco) <= 300),
  data date not null,
  observacoes text check (char_length(observacoes) <= 4000),
  bdi numeric(7,4) not null default 0 check (bdi between 0 and 999),
  imposto numeric(7,4) not null default 0 check (imposto between 0 and 100),
  subtotal numeric(16,2) not null default 0,
  valor_bdi numeric(16,2) not null default 0,
  valor_imposto numeric(16,2) not null default 0,
  total numeric(16,2) not null default 0,
  status text not null default 'rascunho' check (status in ('rascunho','enviado','aprovado','recusado')),
  link_token uuid unique, -- link do PDF para o cliente; nulo até o usuário criar o link
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, numero)
);
create index on public.budgets (user_id, atualizado_em desc);
create index on public.budgets (client_id);

create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets (id) on delete cascade,
  ordem int not null,
  descricao text not null check (char_length(descricao) between 1 and 500),
  unidade text not null default 'un' check (char_length(unidade) between 1 and 12),
  quantidade numeric(14,4) not null check (quantidade between 0 and 999999999),
  valor_unitario numeric(14,2) not null check (valor_unitario between 0 and 999999999),
  total numeric(16,2) not null generated always as (round(quantidade * valor_unitario, 2)) stored
);
create index on public.budget_items (budget_id, ordem);

create table public.price_table (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.users (id) on delete cascade,
  descricao text not null check (char_length(descricao) between 1 and 500),
  unidade text not null default 'un' check (char_length(unidade) between 1 and 12),
  preco numeric(14,2) not null check (preco between 0 and 999999999),
  global boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on public.price_table (user_id, descricao);
create index on public.price_table (descricao) where global;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  chave text not null, -- evita repetir o mesmo aviso
  titulo text not null,
  mensagem text not null,
  lido boolean not null default false,
  email_enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (user_id, chave)
);

-- Eventos do Asaas já processados. Guarda só o identificador, sem dados pessoais.
create table public.asaas_events (
  id text primary key,
  evento text not null,
  resultado text,
  recebido_em timestamptz not null default now()
);

insert into public.plans (id, nome, preco, periodo, descricao, ordem) values
  ('mensal',  'Mensal',  49.90, 'mensal', 'Orçamentos ilimitados, PDF, clientes e banco de preços', 1),
  ('anual',   'Anual',   497.00, 'anual', 'Tudo do mensal, com 2 meses grátis e suporte prioritário', 2),
  ('empresa', 'Empresa', null,   null,    'Vários usuários e suporte dedicado, sob consulta', 3);

-- ---------------------------------------------------------------- funções internas

create function private.fim_do_dia(d date) returns timestamptz
language sql immutable set search_path = '' as $$
  select (d + time '23:59:59') at time zone 'America/Sao_Paulo'
$$;

create function private.hoje() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

create function private.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users u
    where u.id = auth.uid() and u.papel = 'admin' and u.status = 'ativo')
$$;

-- Situação de acesso de um usuário. É a única definição de "liberado" do sistema.
create function private.situacao(p_user uuid)
returns table (acesso boolean, situacao text, plan_id text, inicio timestamptz, vencimento timestamptz)
language sql stable security definer set search_path = '' as $$
  select
    u.status = 'ativo' and u.email_confirmado
      and (u.papel = 'admin' or coalesce(s.vencimento > now(), false)),
    case
      when u.status = 'suspenso' then 'suspended'
      when s.vencimento > now() then s.status
      when exists (select 1 from public.subscriptions o where o.user_id = u.id and o.status = 'overdue') then 'overdue'
      else 'expired'
    end,
    s.plan_id, s.inicio, s.vencimento
  from public.users u
  left join lateral (
    select * from public.subscriptions x
    where x.user_id = u.id and x.vencimento is not null
    order by x.vencimento desc limit 1
  ) s on true
  where u.id = p_user
$$;

create function private.tem_acesso() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select acesso from private.situacao(auth.uid())), false)
$$;

-- Cria o cadastro junto com a conta e inicia o teste de 7 dias quando o e-mail é confirmado.
create function private.sincronizar_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if tg_op = 'INSERT' then
    insert into public.users (id, nome, email, telefone, tipo, email_confirmado, termos_aceitos_em)
    values (
      new.id,
      left(coalesce(nullif(trim(m->>'nome'), ''), split_part(new.email, '@', 1)), 120),
      new.email,
      left(m->>'telefone', 30),
      case when m->>'tipo' in ('engenheiro','arquiteto','tecnico','empreiteiro','autonomo','escritorio','construtora')
        then m->>'tipo' else 'outro' end,
      new.email_confirmed_at is not null,
      case when m->>'aceite_termos' = 'true' then now() end
    );
  else
    update public.users set email = new.email, email_confirmado = new.email_confirmed_at is not null
    where id = new.id;
  end if;

  if new.email_confirmed_at is not null
     and not exists (select 1 from public.subscriptions where user_id = new.id) then
    insert into public.subscriptions (user_id, inicio, vencimento, status)
    values (new.id, now(), now() + interval '7 days', 'trial');
  end if;
  return new;
end $$;

create trigger sincronizar_usuario
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function private.sincronizar_usuario();

-- Refaz status e vencimento de uma assinatura a partir dos pagamentos dela.
-- Por partir sempre do histórico inteiro, repetir ou estornar um pagamento dá o resultado certo.
create function private.recalcular_assinatura(p_sub uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.subscriptions;
  v_fim timestamptz;
  v_inicio date;
  v_atraso boolean;
begin
  select * into strict s from public.subscriptions where id = p_sub for update;
  select
    max(private.fim_do_dia((greatest(p.vencimento, p.data)
      + case s.periodo when 'anual' then interval '1 year' else interval '1 month' end)::date))
      filter (where p.status = 'pago'),
    min(p.data) filter (where p.status = 'pago'),
    coalesce(bool_or(p.status = 'vencido'), false)
  into v_fim, v_inicio, v_atraso
  from public.payments p where p.subscription_id = p_sub;

  update public.subscriptions set
    vencimento = v_fim,
    inicio = v_inicio::timestamp at time zone 'America/Sao_Paulo',
    status = case
      when s.status = 'canceled' then 'canceled'
      when v_atraso then 'overdue'
      when v_fim is null then 'pending'
      when v_fim > now() then 'active'
      else 'expired'
    end
  where id = p_sub;
end $$;

create function private.avisar(p_user uuid, p_chave text, p_titulo text, p_mensagem text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, chave, titulo, mensagem)
  values (p_user, p_chave, p_titulo, p_mensagem)
  on conflict (user_id, chave) do nothing
$$;

revoke all on all functions in schema private from public;
grant execute on function private.tem_acesso(), private.eh_admin() to authenticated;

-- ---------------------------------------------------------------- funções do usuário

create function public.minha_situacao() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'nome', u.nome, 'email', u.email, 'admin', private.eh_admin(),
    'acesso', s.acesso, 'situacao', s.situacao, 'plano', p.nome,
    'inicio', s.inicio, 'vencimento', s.vencimento,
    'dias', (s.vencimento at time zone 'America/Sao_Paulo')::date - private.hoje(),
    'orcamentos', (select count(*) from public.budgets b where b.user_id = u.id),
    'avisos', (select count(*) from public.notifications n where n.user_id = u.id and not n.lido))
  from public.users u
  cross join lateral private.situacao(u.id) s
  left join public.plans p on p.id = s.plan_id
  where u.id = auth.uid()
$$;

create function private.exigir_acesso() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.tem_acesso() then
    raise exception 'Acesso bloqueado' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function private.proximo_numero(p_user uuid) returns int
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('budget:' || p_user::text, 0));
  return (select coalesce(max(numero), 0) + 1 from public.budgets where user_id = p_user);
end $$;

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
    insert into public.budgets (user_id, numero, titulo, data)
    values (v_user, private.proximo_numero(v_user), trim(p_dados->>'titulo'), (p_dados->>'data')::date)
    returning id into v_id;
  else
    perform 1 from public.budgets where id = v_id and user_id = v_user for update;
    if not found then
      raise exception 'Orçamento não encontrado' using errcode = '42501';
    end if;
  end if;

  delete from public.budget_items where budget_id = v_id;
  insert into public.budget_items (budget_id, ordem, descricao, unidade, quantidade, valor_unitario)
  select v_id, i.ord, trim(i.v->>'descricao'), coalesce(nullif(trim(i.v->>'unidade'), ''), 'un'),
         (i.v->>'quantidade')::numeric, (i.v->>'valor_unitario')::numeric
  from jsonb_array_elements(v_itens) with ordinality as i(v, ord);

  update public.budgets b set
    client_id = v_client,
    titulo = trim(p_dados->>'titulo'),
    cliente = nullif(trim(p_dados->>'cliente'), ''),
    telefone = nullif(trim(p_dados->>'telefone'), ''),
    endereco = nullif(trim(p_dados->>'endereco'), ''),
    data = (p_dados->>'data')::date,
    observacoes = nullif(trim(p_dados->>'observacoes'), ''),
    status = coalesce(p_dados->>'status', b.status),
    bdi = c.bdi, imposto = c.imposto, subtotal = c.subtotal,
    valor_bdi = c.valor_bdi, valor_imposto = c.valor_imposto,
    total = c.subtotal + c.valor_bdi + c.valor_imposto,
    atualizado_em = now()
  from (
    select a.*, round((a.subtotal + a.valor_bdi) * a.imposto / 100, 2) as valor_imposto
    from (
      select t.*, round(t.subtotal * t.bdi / 100, 2) as valor_bdi
      from (
        select coalesce((select sum(total) from public.budget_items where budget_id = v_id), 0) as subtotal,
               coalesce(p_dados->>'bdi', '0')::numeric(7,4) as bdi,
               coalesce(p_dados->>'imposto', '0')::numeric(7,4) as imposto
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
  insert into public.budgets (user_id, client_id, numero, titulo, cliente, telefone, endereco, data,
    observacoes, bdi, imposto, subtotal, valor_bdi, valor_imposto, total)
  select user_id, client_id, private.proximo_numero(v_user), left(titulo, 151) || ' (cópia)', cliente, telefone,
    endereco, private.hoje(), observacoes, bdi, imposto, subtotal, valor_bdi, valor_imposto, total
  from public.budgets where id = p_id and user_id = v_user
  returning id into v_id;
  if v_id is null then
    raise exception 'Orçamento não encontrado' using errcode = '42501';
  end if;
  insert into public.budget_items (budget_id, ordem, descricao, unidade, quantidade, valor_unitario)
  select v_id, ordem, descricao, unidade, quantidade, valor_unitario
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
  update public.budgets set
    link_token = case when p_ativo then coalesce(link_token, gen_random_uuid()) end,
    status = case when p_ativo and status = 'rascunho' then 'enviado' else status end
  where id = p_id and user_id = v_user
  returning link_token into v_token;
  if not found then
    raise exception 'Orçamento não encontrado' using errcode = '42501';
  end if;
  return v_token;
end $$;

-- ---------------------------------------------------------------- funções do servidor (service_role)

create function public.processar_evento_asaas(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_pag jsonb := p->'payment';
  v_evento text := p->>'event';
  v_quando timestamp := coalesce((p->>'dateCreated')::timestamp, now() at time zone 'America/Sao_Paulo');
  v_sub public.subscriptions;
  v_status text;
  v_res text := 'ignorado';
  v_pago_em date;
begin
  insert into public.asaas_events (id, evento) values (p->>'id', v_evento) on conflict do nothing;
  if not found then return 'duplicado'; end if;

  if v_evento in ('SUBSCRIPTION_DELETED','SUBSCRIPTION_INACTIVATED') then
    update public.subscriptions set status = 'canceled' where asaas_id = p->'subscription'->>'id';
    if found then v_res := 'cancelado'; end if;
  elsif jsonb_typeof(v_pag) = 'object' then
    select * into v_sub from public.subscriptions
      where asaas_id = v_pag->>'subscription'
         or (asaas_id is null and id::text = v_pag->>'externalReference')
      limit 1 for update;
    -- A conta do Asaas pode ter outras cobranças, que não são deste sistema.
    if found then
      v_status := case
        when coalesce((v_pag->>'deleted')::boolean, false) then 'cancelado'
        when v_pag->>'status' in ('RECEIVED','CONFIRMED','RECEIVED_IN_CASH','DUNNING_RECEIVED',
                                  'REFUND_REQUESTED','REFUND_IN_PROGRESS') then 'pago'
        when v_pag->>'status' in ('REFUNDED','CHARGEBACK_REQUESTED','CHARGEBACK_DISPUTE',
                                  'AWAITING_CHARGEBACK_REVERSAL') then 'estornado'
        when v_pag->>'status' in ('OVERDUE','DUNNING_REQUESTED') then 'vencido'
        else 'pendente' end;
      v_pago_em := case when v_status in ('pago','estornado') then
        coalesce(v_pag->>'clientPaymentDate', v_pag->>'confirmedDate', v_pag->>'paymentDate', v_quando::text)::date end;

      if v_sub.asaas_id is null then
        update public.subscriptions set asaas_id = v_pag->>'subscription' where id = v_sub.id;
      end if;

      insert into public.payments as pg (user_id, subscription_id, valor, vencimento, data, metodo, status,
        asaas_id, fatura_url, evento_em)
      values (v_sub.user_id, v_sub.id, (v_pag->>'value')::numeric, (v_pag->>'dueDate')::date, v_pago_em,
        v_pag->>'billingType', v_status, v_pag->>'id', v_pag->>'invoiceUrl', v_quando)
      on conflict (asaas_id) do update set
        valor = excluded.valor, vencimento = excluded.vencimento, data = excluded.data,
        metodo = excluded.metodo, status = excluded.status, fatura_url = excluded.fatura_url,
        evento_em = excluded.evento_em
      where pg.evento_em is null or pg.evento_em <= excluded.evento_em;

      if not found then
        v_res := 'fora de ordem';
      else
        perform private.recalcular_assinatura(v_sub.id);
        v_res := v_status;
        if v_status = 'pago' then
          perform private.avisar(v_sub.user_id, 'pago:' || (v_pag->>'id'), 'Pagamento confirmado',
            'Recebemos seu pagamento e seu acesso ao OAP Orça está liberado.');
        elsif v_status = 'vencido' then
          perform private.avisar(v_sub.user_id, 'atraso:' || (v_pag->>'id'), 'Pagamento em atraso',
            'Sua fatura venceu e ainda não foi paga. Pague em Minha assinatura para manter o acesso. Seus dados continuam salvos.');
        end if;
      end if;
    end if;
  end if;

  update public.asaas_events set resultado = v_res where id = p->>'id';
  return v_res;
end $$;

-- Roda uma vez por dia. Cria os avisos de 5, 3 e 1 dia e o de vencimento, sem repetir.
-- Se a rotina falhar em um dia, o aviso sai na execução seguinte.
create function public.gerar_avisos() returns int
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_marco int;
  v_n int := 0;
begin
  update public.subscriptions set status = 'expired'
  where status in ('trial','active') and vencimento <= now();

  for r in
    select u.id, s.situacao, s.vencimento,
           (s.vencimento at time zone 'America/Sao_Paulo')::date - private.hoje() as dias
    from public.users u cross join lateral private.situacao(u.id) s
    where u.status = 'ativo' and u.papel <> 'admin'
      and s.vencimento between now() - interval '3 days' and now() + interval '6 days'
  loop
    if r.vencimento <= now() then
      perform private.avisar(r.id, 'venceu:' || r.vencimento::date, 'Seu acesso venceu',
        'Seu acesso ao OAP Orça está bloqueado. Seus dados continuam salvos e voltam assim que você renovar.');
      v_n := v_n + 1;
    elsif r.dias <= 5 then
      v_marco := case when r.dias <= 1 then 1 when r.dias <= 3 then 3 else 5 end;
      perform private.avisar(r.id, 'vence' || v_marco || ':' || r.vencimento::date,
        case when r.situacao = 'trial' then 'Seu teste está acabando' else 'Sua assinatura está perto de vencer' end,
        case when r.situacao = 'trial' then 'Seu teste grátis' else 'Seu acesso ao OAP Orça' end
          || case r.dias when 0 then ' termina hoje.' when 1 then ' termina amanhã.' else ' termina em ' || r.dias || ' dias.' end
          || ' Veja em Minha assinatura como continuar usando.');
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end $$;

-- ---------------------------------------------------------------- funções do administrador

create function private.exigir_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.eh_admin() then
    raise exception 'Somente administradores' using errcode = '42501';
  end if;
end $$;

create function public.admin_usuarios(p_busca text default '', p_filtro text default 'todos')
returns table (id uuid, nome text, email text, telefone text, tipo text, criado_em timestamptz,
  situacao text, plano text, vencimento timestamptz, dias int, orcamentos bigint, pago numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.exigir_admin();
  return query
  select * from (
    select u.id, u.nome, u.email, u.telefone, u.tipo, u.criado_em, s.situacao, p.nome as plano, s.vencimento,
      (s.vencimento at time zone 'America/Sao_Paulo')::date - private.hoje() as dias,
      (select count(*) from public.budgets b where b.user_id = u.id),
      (select coalesce(sum(g.valor), 0) from public.payments g where g.user_id = u.id and g.status = 'pago')
    from public.users u
    cross join lateral private.situacao(u.id) s
    left join public.plans p on p.id = s.plan_id
    where u.papel <> 'admin'
  ) t
  where (p_busca = '' or t.nome ilike '%' || p_busca || '%' or t.email ilike '%' || p_busca || '%')
    and case p_filtro
      when 'teste' then t.situacao = 'trial'
      when 'ativos' then t.situacao <> 'suspended' and t.vencimento > now()
      when 'vencendo' then t.situacao <> 'suspended' and t.vencimento > now() and t.dias <= 5
      when 'vencidos' then t.situacao <> 'suspended' and (t.vencimento is null or t.vencimento <= now())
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
      'teste', count(*) filter (where situacao = 'trial'),
      'ativos', count(*) filter (where situacao <> 'suspended' and vencimento > now()),
      'vencendo', count(*) filter (where situacao <> 'suspended' and vencimento > now() and dias <= 5),
      'vencidos', count(*) filter (where situacao <> 'suspended' and (vencimento is null or vencimento <= now())),
      'suspensos', count(*) filter (where situacao = 'suspended'),
      'receita', (select coalesce(jsonb_agg(jsonb_build_object('mes', to_char(m, 'YYYY-MM'), 'valor',
          (select coalesce(sum(valor), 0) from public.payments
            where status = 'pago' and data >= m and data < m + interval '1 month')) order by m), '[]'::jsonb)
        from generate_series(date_trunc('month', private.hoje()::timestamp) - interval '5 months',
          date_trunc('month', private.hoje()::timestamp), interval '1 month') m))
    from t);
end $$;

create function public.admin_definir_status(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.exigir_admin();
  update public.users set status = p_status where id = p_user and papel <> 'admin';
end $$;

-- Cortesia: soma dias ao acesso atual, sem cobrança.
create function public.admin_liberar_dias(p_user uuid, p_dias int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.exigir_admin();
  if p_dias is null or p_dias not between 1 and 366 then
    raise exception 'Informe de 1 a 366 dias' using errcode = '22023';
  end if;
  insert into public.subscriptions (user_id, inicio, vencimento, status)
  select u.id, now(), greatest(now(), coalesce(s.vencimento, now())) + make_interval(days => p_dias), 'trial'
  from public.users u cross join lateral private.situacao(u.id) s
  where u.id = p_user and u.papel <> 'admin';
end $$;

-- ---------------------------------------------------------------- permissões

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon;
grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant select on public.plans to anon, authenticated;
grant select on public.users, public.subscriptions, public.payments, public.notifications to authenticated;
grant update (nome, telefone, tipo, empresa, registro) on public.users to authenticated;
grant update (lido) on public.notifications to authenticated;
grant select, delete on public.budgets to authenticated;
grant select on public.budget_items to authenticated;
grant select, delete on public.clients, public.price_table to authenticated;
grant insert (nome, telefone, email, endereco), update (nome, telefone, email, endereco) on public.clients to authenticated;
grant insert (descricao, unidade, preco, global), update (descricao, unidade, preco, global) on public.price_table to authenticated;

grant execute on function public.minha_situacao(), public.salvar_orcamento(uuid, jsonb),
  public.duplicar_orcamento(uuid), public.compartilhar_orcamento(uuid, boolean),
  public.admin_usuarios(text, text), public.admin_resumo(),
  public.admin_definir_status(uuid, text), public.admin_liberar_dias(uuid, int) to authenticated;
grant execute on function public.processar_evento_asaas(jsonb), public.gerar_avisos() to service_role;

alter table public.users enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.clients enable row level security;
alter table public.budgets enable row level security;
alter table public.budget_items enable row level security;
alter table public.price_table enable row level security;
alter table public.notifications enable row level security;
alter table public.asaas_events enable row level security; -- sem políticas: só service_role

create policy "planos visíveis" on public.plans for select using (ativo);

-- Continuam visíveis com o acesso vencido, para a pessoa conseguir renovar.
create policy "próprio cadastro" on public.users for select to authenticated using (id = (select auth.uid()));
create policy "editar próprio cadastro" on public.users for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "próprias assinaturas" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "próprios pagamentos" on public.payments for select to authenticated using (user_id = (select auth.uid()));
create policy "próprios avisos" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "marcar avisos" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Só com acesso liberado.
create policy "próprios clientes" on public.clients for all to authenticated
  using (user_id = (select auth.uid()) and (select private.tem_acesso()))
  with check (user_id = (select auth.uid()) and (select private.tem_acesso()));
create policy "ler próprios orçamentos" on public.budgets for select to authenticated
  using (user_id = (select auth.uid()) and (select private.tem_acesso()));
create policy "excluir próprios orçamentos" on public.budgets for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.tem_acesso()));
create policy "ler próprios itens" on public.budget_items for select to authenticated
  using (exists (select 1 from public.budgets b where b.id = budget_id));
create policy "ler preços" on public.price_table for select to authenticated
  using ((global or user_id = (select auth.uid())) and (select private.tem_acesso()));
create policy "criar preços" on public.price_table for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.tem_acesso()) and (not global or (select private.eh_admin())));
create policy "editar preços" on public.price_table for update to authenticated
  using ((user_id = (select auth.uid()) or (global and (select private.eh_admin()))) and (select private.tem_acesso()))
  with check ((user_id = (select auth.uid()) or (global and (select private.eh_admin())))
    and (select private.tem_acesso()) and (not global or (select private.eh_admin())));
create policy "excluir preços" on public.price_table for delete to authenticated
  using ((user_id = (select auth.uid()) or (global and (select private.eh_admin()))) and (select private.tem_acesso()));
