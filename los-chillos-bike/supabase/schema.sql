-- Los Chillos Bike · esquema de Supabase
-- Tablas: motos, promos, admins · Bucket público: fotos
-- Lectura pública; escritura solo para correos registrados en public.admins.

create table if not exists public.motos (
  id           text primary key,
  marca        text not null,
  modelo       text not null,
  cc           integer not null default 0,
  color        text not null default '',
  tipo         text not null default 'trail' check (tipo in ('trail','naked','clasica','urbana')),
  precio       numeric,
  precio_antes numeric,
  estado       text not null default 'disponible' check (estado in ('disponible','vendida')),
  destacada    boolean not null default false,
  fotos        text[] not null default '{}',
  extras       text[] not null default '{}',
  descripcion  text not null default '',
  anio         text not null default '',
  km           integer,
  orden        integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.promos (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null,
  texto      text not null default '',
  hasta      date,
  activa     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.admins (
  email text primary key
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists motos_touch on public.motos;
create trigger motos_touch before update on public.motos
  for each row execute function public.touch_updated_at();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where email = lower(coalesce(auth.jwt() ->> 'email','')));
$$;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.motos  enable row level security;
alter table public.promos enable row level security;
alter table public.admins enable row level security;  -- sin políticas: nadie la lee desde la web

drop policy if exists "motos lectura publica" on public.motos;
create policy "motos lectura publica" on public.motos for select using (true);
drop policy if exists "motos escritura admin" on public.motos;
create policy "motos escritura admin" on public.motos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "promos lectura publica" on public.promos;
create policy "promos lectura publica" on public.promos for select using (true);
drop policy if exists "promos escritura admin" on public.promos;
create policy "promos escritura admin" on public.promos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Fotos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "fotos leer admin" on storage.objects;
create policy "fotos leer admin" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.is_admin());  -- necesario para poder borrar
drop policy if exists "fotos subir admin" on storage.objects;
create policy "fotos subir admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.is_admin());
drop policy if exists "fotos editar admin" on storage.objects;
create policy "fotos editar admin" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.is_admin());
drop policy if exists "fotos borrar admin" on storage.objects;
create policy "fotos borrar admin" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.is_admin());
