-- Cierre de permisos que no hacen falta y freno a envíos masivos desde el formulario.

-- El público solo lee propiedades y proyectos publicados.
revoke insert, update, delete, truncate, references, trigger on public.propiedades, public.proyectos from anon;

-- Tablas de Infinito creadas aquí sin protección. Están vacías.
alter table public.infinito_alumnos enable row level security;
alter table public.infinito_consultas enable row level security;
alter table public.infinito_clases_prueba enable row level security;
revoke all on public.infinito_alumnos, public.infinito_consultas, public.infinito_clases_prueba from anon, authenticated;

-- Las fotos se siguen viendo por su dirección; lo que se cierra es listar todos los archivos.
drop policy if exists "Lectura pública imagenes" on storage.objects;
drop policy if exists "admin lista imagenes" on storage.objects;
create policy "admin lista imagenes" on storage.objects for select to authenticated
  using (bucket_id = 'imagenes' and (select public.es_admin()));
update storage.buckets set file_size_limit = 20971520, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif'] where id = 'imagenes';

-- Formulario web: máximo 5 consultas por teléfono y 60 en total por hora.
create or replace function public.limitar_web() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.origen = 'web' and (
    (select count(*) from public.clientes where origen = 'web' and created_at > now() - interval '1 hour') >= 60
    or (select count(*) from public.clientes where origen = 'web' and created_at > now() - interval '1 hour'
        and regexp_replace(telefono, '\D', '', 'g') = regexp_replace(new.telefono, '\D', '', 'g')) >= 5
  ) then raise exception 'Demasiadas consultas' using errcode = 'P0001'; end if;
  return new;
end $$;
revoke execute on function public.limitar_web(), public.anotar_estado() from public, anon, authenticated;
drop trigger if exists clientes_limite on public.clientes;
create trigger clientes_limite before insert on public.clientes for each row execute function public.limitar_web();
