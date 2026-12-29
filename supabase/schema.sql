-- Schema Hair Club (Supabase / Postgres) com RLS por salon_id
-- Sem SECURITY DEFINER em public e sem uso de auth.role() ou user_metadata.

create table if not exists public.salons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Hair Club',
  owner_name text not null default '',
  tagline text not null default 'Consultoria capilar personalizada',
  whatsapp text not null default '',
  primary_color text not null default '#5B2333',
  secondary_color text not null default '#C59B76',
  logo_url text not null default '',
  services jsonb not null default '["Hidratação profunda","Cronograma capilar personalizado","Corte visagista","Tratamento de reconstrução","Finalização e definição de cachos"]'::jsonb,
  preferred_brands jsonb not null default '[]'::jsonb,
  report_footer text not null default 'Este relatório é uma orientação cosmética de apoio à profissional do salão e não substitui diagnóstico médico ou dermatológico.',
  show_prices boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_salons_owner_id on public.salons(owner_id);

create table if not exists public.salon_members (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'professional' check (role in ('admin', 'professional', 'assistant')),
  created_at timestamptz not null default now(),
  unique (salon_id, user_id)
);

create index if not exists idx_salon_members_user_id on public.salon_members(user_id);
create index if not exists idx_salon_members_salon_id on public.salon_members(salon_id);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  name text not null,
  brand text not null,
  category text not null,
  hair_types jsonb not null default '[]'::jsonb,
  price_tier text not null default 'intermediária' check (price_tier in ('econômica', 'intermediária', 'premium')),
  reference_price numeric(10, 2),
  price_date date,
  store_url text,
  sold_by_salon boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_salon_id on public.products(salon_id);

create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  client_name text not null default 'Cliente',
  main_goal text not null default '',
  curl_pattern text not null default '',
  confidence text not null default 'média' check (confidence in ('alta', 'média', 'baixa')),
  mode text not null default 'demo' check (mode in ('demo', 'ai')),
  demo_reason text,
  allergies text,
  report_json jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_analyses_salon_id_created on public.analyses(salon_id, created_at desc);

-- Habilita RLS em todas as tabelas expostas
alter table public.salons enable row level security;
alter table public.salon_members enable row level security;
alter table public.products enable row level security;
alter table public.analyses enable row level security;

-- Permissões de tabela (Data API) apenas para usuários autenticados
revoke all on table public.salons from anon;
revoke all on table public.salon_members from anon;
revoke all on table public.products from anon;
revoke all on table public.analyses from anon;

grant select, insert, update, delete on table public.salons to authenticated;
grant select, insert, update, delete on table public.salon_members to authenticated;
grant select, insert, update, delete on table public.products to authenticated;
grant select, insert, update, delete on table public.analyses to authenticated;

-- Políticas: salon_members
drop policy if exists "members_select_own" on public.salon_members;
create policy "members_select_own" on public.salon_members
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "members_insert_owner" on public.salon_members;
create policy "members_insert_owner" on public.salon_members
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.salons s
      where s.id = salon_members.salon_id and s.owner_id = (select auth.uid())
    )
  );

drop policy if exists "members_update_owner" on public.salon_members;
create policy "members_update_owner" on public.salon_members
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Políticas: salons
drop policy if exists "salons_select_member" on public.salons;
create policy "salons_select_member" on public.salons
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.salon_members m
      where m.salon_id = salons.id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "salons_insert_owner" on public.salons;
create policy "salons_insert_owner" on public.salons
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "salons_update_owner" on public.salons;
create policy "salons_update_owner" on public.salons
  for update to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.salon_members m
      where m.salon_id = salons.id
        and m.user_id = (select auth.uid())
        and m.role = 'admin'
    )
  )
  with check (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.salon_members m
      where m.salon_id = salons.id
        and m.user_id = (select auth.uid())
        and m.role = 'admin'
    )
  );

-- Políticas: products
drop policy if exists "products_select_member" on public.products;
create policy "products_select_member" on public.products
  for select to authenticated
  using (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = products.salon_id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "products_insert_member" on public.products;
create policy "products_insert_member" on public.products
  for insert to authenticated
  with check (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = products.salon_id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "products_update_member" on public.products;
create policy "products_update_member" on public.products
  for update to authenticated
  using (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = products.salon_id and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = products.salon_id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "products_delete_member" on public.products;
create policy "products_delete_member" on public.products
  for delete to authenticated
  using (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = products.salon_id and m.user_id = (select auth.uid())
    )
  );

-- Políticas: analyses
drop policy if exists "analyses_select_member" on public.analyses;
create policy "analyses_select_member" on public.analyses
  for select to authenticated
  using (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = analyses.salon_id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "analyses_insert_member" on public.analyses;
create policy "analyses_insert_member" on public.analyses
  for insert to authenticated
  with check (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = analyses.salon_id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "analyses_update_member" on public.analyses;
create policy "analyses_update_member" on public.analyses
  for update to authenticated
  using (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = analyses.salon_id and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = analyses.salon_id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "analyses_delete_member" on public.analyses;
create policy "analyses_delete_member" on public.analyses
  for delete to authenticated
  using (
    exists (
      select 1 from public.salon_members m
      where m.salon_id = analyses.salon_id and m.user_id = (select auth.uid())
    )
  );
