-- Ejecutar DESPUÉS de publicar el sitio nuevo (el anterior pide todas las columnas y dejaría de cargar).
-- Impide que un visitante lea la dirección de las propiedades.
begin;
revoke select on public.propiedades from anon;
grant select (id,titulo,tipo,operacion,precio,moneda,superficie_total,superficie_util,dormitorios,banos,zona,descripcion,imagenes,destacada,activa,created_at) on public.propiedades to anon;
commit;
