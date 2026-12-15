-- webwhat? dashboard — esquema inicial
-- Correr no SQL Editor da Supabase (projeto novo da dashboard).

create extension if not exists pgcrypto;

-- ── Clientes ───────────────────────────────────────────────
create table if not exists public.clientes (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  nif         text unique,
  morada      text,
  email       text,
  telefone    text,
  notas       text,
  created_at  timestamptz not null default now()
);

-- ── Projetos (valor acordado + anuidade) ───────────────────
create table if not exists public.projetos (
  id                 uuid primary key default gen_random_uuid(),
  cliente_id         uuid references public.clientes(id) on delete set null,
  nome               text not null,
  valor_acordado     numeric(12,2),          -- sem IVA
  anuidade           numeric(12,2),          -- sem IVA, por ano
  inicio             date,
  proxima_renovacao  date,
  estado             text not null default 'em_curso'
                     check (estado in ('proposta','em_curso','entregue','cancelado')),
  notas              text,
  created_at         timestamptz not null default now()
);

-- ── Documentos (notas de pagamento, faturas, recibos, orçamentos, despesas)
create table if not exists public.documentos (
  id             uuid primary key default gen_random_uuid(),
  tipo           text not null check (tipo in ('nota_pagamento','fatura','recibo','orcamento','despesa')),
  numero         text,
  data           date not null,
  vencimento     date,
  cliente_id     uuid references public.clientes(id) on delete set null,
  projeto_id     uuid references public.projetos(id) on delete set null,
  fornecedor     text,
  descricao      text,
  valor_base     numeric(12,2) not null default 0,  -- sem IVA
  iva_taxa       numeric(5,2),
  iva            numeric(12,2) not null default 0,
  total          numeric(12,2) not null default 0,  -- com IVA
  retencao       numeric(12,2) not null default 0,  -- retenção na fonte de IRS
  a_receber      numeric(12,2) not null default 0,  -- o que entra (ou sai) da conta
  estado         text not null default 'pendente'
                 check (estado in ('pendente','pago','aceite','recusado','expirado','cancelado')),
  pago_em        date,
  ficheiro_path  text,
  ficheiro_nome  text,
  ficheiro_hash  text unique,                       -- impede carregar o mesmo ficheiro duas vezes
  extracao       jsonb,                             -- o que a leitura automática encontrou
  created_at     timestamptz not null default now()
);

create index if not exists documentos_data_idx    on public.documentos (data desc);
create index if not exists documentos_cliente_idx on public.documentos (cliente_id);
create index if not exists documentos_projeto_idx on public.documentos (projeto_id);
create index if not exists projetos_cliente_idx   on public.projetos (cliente_id);

-- ── Segurança: só o dono entra ────────────────────────────
-- Mesmo que alguém crie conta com a chave pública, não vê nada.
create or replace function public.e_dono() returns boolean
language sql stable security invoker set search_path = ''
as $$ select coalesce(auth.jwt() ->> 'email', '') = 'tomas.casalinhos21@gmail.com' $$;

alter table public.clientes   enable row level security;
alter table public.projetos   enable row level security;
alter table public.documentos enable row level security;
create policy "dono" on public.clientes   for all to authenticated using ((select public.e_dono())) with check ((select public.e_dono()));
create policy "dono" on public.projetos   for all to authenticated using ((select public.e_dono())) with check ((select public.e_dono()));
create policy "dono" on public.documentos for all to authenticated using ((select public.e_dono())) with check ((select public.e_dono()));

-- ── Storage: ficheiros privados ────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 15728640,
        array['application/pdf','image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;

create policy "documentos dono ler"    on storage.objects for select to authenticated using (bucket_id = 'documentos' and (select public.e_dono()));
create policy "documentos dono criar"  on storage.objects for insert to authenticated with check (bucket_id = 'documentos' and (select public.e_dono()));
create policy "documentos dono apagar" on storage.objects for delete to authenticated using (bucket_id = 'documentos' and (select public.e_dono()));
