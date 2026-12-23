-- Ejecutar una vez, cuando la base esté activa.
-- Crea la lista de clientes, define quién administra y agrega lo que necesita el panel nuevo.
begin;

create table if not exists public.administradores (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.administradores enable row level security;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.administradores where user_id = (select auth.uid())) $$;
revoke all on function public.es_admin() from public;
grant execute on function public.es_admin() to authenticated;

create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  telefono text check (char_length(telefono) <= 30),
  email text check (char_length(email) <= 160),
  marca text not null default 'inmobiliaria' check (marca in ('inmobiliaria','home')),
  tipo text not null default 'otro' check (tipo in ('busca','visita','publica','cotiza','otro')),
  mensaje text check (char_length(mensaje) <= 2000),
  propiedad_id text check (char_length(propiedad_id) <= 60),
  propiedad_titulo text check (char_length(propiedad_titulo) <= 200),
  estado text not null default 'nuevo' check (estado in ('nuevo','contactado','visita','negociacion','cerrado','perdido')),
  notas text,
  origen text not null default 'panel' check (origen in ('web','panel'))
);
create index if not exists clientes_fecha on public.clientes (created_at desc);
alter table public.clientes enable row level security;

-- La web solo puede agregar consultas nuevas; no puede leer ni cambiar nada.
revoke all on public.clientes from anon;
grant insert (nombre, telefono, email, marca, tipo, mensaje, propiedad_id, propiedad_titulo, origen) on public.clientes to anon;
grant select, insert, update, delete on public.clientes to authenticated;
drop policy if exists "web agrega consultas" on public.clientes;
create policy "web agrega consultas" on public.clientes for insert to anon
  with check (origen = 'web' and estado = 'nuevo' and notas is null);
drop policy if exists "admin maneja clientes" on public.clientes;
create policy "admin maneja clientes" on public.clientes for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

-- Trabajos de GV Home: nuevos tipos y foto del antes.
alter table public.proyectos drop constraint if exists proyectos_tipo_check;
alter table public.proyectos add column if not exists imagen_antes text;

commit;

-- Después de crear el usuario admin@gvinversora.com en Authentication > Users:
-- insert into public.administradores select id from auth.users where email = 'admin@gvinversora.com';
-- Pendiente al activar: revisar las reglas actuales de propiedades, proyectos y del bucket imagenes
-- para que solo es_admin() pueda escribir.
