-- Prumo — tabelas com prefixo prumo_ num banco compartilhado.
-- Só cria objetos novos (tabelas, índices, políticas e bucket com o prefixo). Não altera nem apaga
-- nada que já exista no banco. Pode rodar mais de uma vez.

-- Funil de visitas (aba Ao vivo / Visão geral). Gravado só pelo servidor.
create table if not exists public.prumo_funnel_events (
  id uuid not null default gen_random_uuid() primary key,
  session_id text not null,
  event_type text not null,
  path text,
  bundle_id text,
  bundle_name text,
  value numeric,
  referrer text,
  user_agent text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  metadata jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_prumo_funnel_events_created_at on public.prumo_funnel_events (created_at desc);
create index if not exists idx_prumo_funnel_events_session on public.prumo_funnel_events (session_id);
create index if not exists idx_prumo_funnel_events_type on public.prumo_funnel_events (event_type);
alter table public.prumo_funnel_events enable row level security;
revoke all on public.prumo_funnel_events from anon, authenticated;
grant all on public.prumo_funnel_events to service_role;
alter table public.prumo_funnel_events replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.prumo_funnel_events;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- Configurações públicas da loja (botão de WhatsApp etc.).
create table if not exists public.prumo_site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.prumo_site_settings enable row level security;
revoke all on public.prumo_site_settings from anon, authenticated;
grant all on public.prumo_site_settings to service_role;
insert into public.prumo_site_settings (key, value) values ('whatsapp_enabled', 'true'::jsonb)
on conflict (key) do nothing;

-- Rastreios (guardam CPF): só o servidor acessa.
create table if not exists public.prumo_rastreios (
  id uuid primary key default gen_random_uuid(),
  pedido text not null,
  nome text not null,
  email text not null,
  endereco text,
  cidade text,
  estado text,
  cep text,
  codigo_rastreio text not null unique,
  status text not null default 'pedido_recebido',
  data_criacao timestamptz not null default now(),
  data_atualizacao timestamptz not null default now()
);
alter table public.prumo_rastreios enable row level security;
revoke all on public.prumo_rastreios from anon, authenticated;
grant all on public.prumo_rastreios to service_role;

-- Chaves e segredos do /admin (gateways, Pushcut, Meta): só o servidor.
create table if not exists public.prumo_private_settings (
  key text primary key,
  value text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.prumo_private_settings enable row level security;
revoke all on public.prumo_private_settings from anon, authenticated;
grant all on public.prumo_private_settings to service_role;

-- Pedidos (Pix e cartão): só o servidor.
create table if not exists public.prumo_pix_orders (
  id text primary key,
  status text not null default 'waiting_payment',
  amount_cents integer not null,
  customer jsonb not null,
  bundle_id text not null,
  bundle_name text not null,
  utm jsonb,
  fbp text,
  fbc text,
  ip text,
  ua text,
  url text,
  paid_reported_at timestamptz,
  report_result jsonb,
  comprovantes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_prumo_pix_orders_created_at on public.prumo_pix_orders (created_at desc);
alter table public.prumo_pix_orders enable row level security;
revoke all on public.prumo_pix_orders from anon, authenticated;
grant all on public.prumo_pix_orders to service_role;

-- Comprovantes do Pix: bucket privado próprio.
insert into storage.buckets (id, name, public)
values ('prumo-comprovantes', 'prumo-comprovantes', false)
on conflict (id) do nothing;

select 'ok: tabelas prumo_ prontas' as resultado;
