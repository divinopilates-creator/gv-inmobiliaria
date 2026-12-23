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
  rut text check (char_length(rut) <= 15),
  proxima_accion text check (char_length(proxima_accion) <= 200),
  proxima_fecha date,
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

-- Historial de cada cliente. Los cambios de estado se anotan solos.
create table if not exists public.actividades (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  tipo text not null check (tipo in ('llamada','whatsapp','correo','reunion','nota','estado')),
  detalle text not null check (char_length(detalle) <= 2100)
);
create index if not exists actividades_cliente on public.actividades (cliente_id, created_at desc);

create or replace function public.anotar_estado() returns trigger language plpgsql set search_path = ''
as $$ begin
  insert into public.actividades (cliente_id, tipo, detalle) values (new.id, 'estado', new.estado);
  return new;
end $$;
drop trigger if exists clientes_estado on public.clientes;
create trigger clientes_estado after update of estado on public.clientes
  for each row when (old.estado is distinct from new.estado) execute function public.anotar_estado();

-- Órdenes de visita y órdenes que entregan los propietarios para vender o arrendar.
create table if not exists public.ordenes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  created_at timestamptz not null default now(),
  tipo text not null check (tipo in ('visita','mandato')),
  operacion text not null check (operacion in ('venta','arriendo')),
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  propiedad_id text,
  propiedad_titulo text not null check (char_length(propiedad_titulo) <= 200),
  estado text not null,
  fecha timestamptz,
  resultado text,
  precio numeric check (precio >= 0),
  moneda text check (moneda in ('UF','CLP')),
  comision numeric check (comision between 0 and 100),
  exclusiva boolean not null default false,
  inicio date,
  vence date,
  notas text,
  documentos text[] not null default '{}',
  check ((tipo = 'visita' and fecha is not null and estado in ('programada','realizada','cancelada'))
      or (tipo = 'mandato' and estado in ('por_firmar','vigente','terminada')))
);
create index if not exists ordenes_cliente on public.ordenes (cliente_id);

alter table public.actividades enable row level security;
alter table public.ordenes enable row level security;
revoke all on public.actividades, public.ordenes from anon;
grant select, insert, update, delete on public.actividades, public.ordenes to authenticated;
drop policy if exists "admin maneja actividades" on public.actividades;
create policy "admin maneja actividades" on public.actividades for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
drop policy if exists "admin maneja ordenes" on public.ordenes;
create policy "admin maneja ordenes" on public.ordenes for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

-- Documentos firmados: carpeta privada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;
drop policy if exists "admin maneja documentos" on storage.objects;
create policy "admin maneja documentos" on storage.objects for all to authenticated
  using (bucket_id = 'documentos' and (select public.es_admin()))
  with check (bucket_id = 'documentos' and (select public.es_admin()));

-- Trabajos de GV Home: nuevos tipos y foto del antes.
alter table public.proyectos drop constraint if exists proyectos_tipo_check;
alter table public.proyectos add column if not exists imagen_antes text;

-- Precios en UF con decimales.
alter table public.propiedades alter column precio type numeric;

-- Solo los administradores editan; el público ve solo lo publicado.
revoke all on public.administradores from anon, authenticated;
drop policy if exists "Admin insert propiedades" on public.propiedades;
drop policy if exists "Admin update propiedades" on public.propiedades;
drop policy if exists "Admin delete propiedades" on public.propiedades;
drop policy if exists "Lectura pública propiedades" on public.propiedades;
create policy "publico ve publicadas" on public.propiedades for select to anon using (activa);
create policy "admin maneja propiedades" on public.propiedades for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
drop policy if exists "Admin insert proyectos" on public.proyectos;
drop policy if exists "Admin update proyectos" on public.proyectos;
drop policy if exists "Admin delete proyectos" on public.proyectos;
drop policy if exists "Lectura pública proyectos" on public.proyectos;
create policy "publico ve publicados" on public.proyectos for select to anon using (activo);
create policy "admin maneja proyectos" on public.proyectos for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
drop policy if exists "Admin upload imagenes" on storage.objects;
drop policy if exists "Admin delete imagenes" on storage.objects;
create policy "admin sube imagenes" on storage.objects for insert to authenticated
  with check (bucket_id = 'imagenes' and (select public.es_admin()));
create policy "admin borra imagenes" on storage.objects for delete to authenticated
  using (bucket_id = 'imagenes' and (select public.es_admin()));

-- La cuenta que ya administraba el sitio (es la única) sigue siendo administradora.
insert into public.administradores select id from auth.users
where (select count(*) from auth.users) = 1 on conflict do nothing;

commit;

-- Para sumar admin@gvinversora.com: crearlo en Authentication > Users y ejecutar
-- insert into public.administradores select id from auth.users where email = 'admin@gvinversora.com';
