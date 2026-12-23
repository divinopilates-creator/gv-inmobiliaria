-- Órdenes de trabajo, detalle por filas y datos que se imprimen en los documentos.
alter table public.clientes add column if not exists direccion text check (char_length(direccion) <= 250);
alter table public.clientes add column if not exists nacionalidad text check (char_length(nacionalidad) <= 40);

alter table public.ordenes alter column operacion drop not null;
alter table public.ordenes add column if not exists items jsonb not null default '[]' check (jsonb_typeof(items) = 'array');
alter table public.ordenes add column if not exists plazo_meses int check (plazo_meses between 1 and 60);
alter table public.ordenes add column if not exists anticipo numeric check (anticipo >= 0);
alter table public.ordenes add column if not exists forma_pago text check (char_length(forma_pago) <= 300);
alter table public.ordenes drop constraint if exists ordenes_tipo_check;
alter table public.ordenes drop constraint if exists ordenes_check;
alter table public.ordenes add constraint ordenes_tipo_check check (tipo in ('visita','mandato','trabajo'));
alter table public.ordenes add constraint ordenes_check check (
     (tipo = 'visita' and operacion is not null and fecha is not null and estado in ('programada','realizada','cancelada'))
  or (tipo = 'mandato' and operacion is not null and estado in ('por_firmar','vigente','terminada'))
  or (tipo = 'trabajo' and estado in ('por_iniciar','en_curso','entregada','anulada')));

-- Una sola fila. Contiene RUT y cuenta bancaria: solo la lee el administrador.
create table if not exists public.ajustes (
  id int primary key default 1 check (id = 1),
  datos jsonb not null default '{}'
);
alter table public.ajustes enable row level security;
revoke all on public.ajustes from anon;
grant select, insert, update on public.ajustes to authenticated;
drop policy if exists "admin maneja ajustes" on public.ajustes;
create policy "admin maneja ajustes" on public.ajustes for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
