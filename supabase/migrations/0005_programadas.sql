/* ------------------------------------------------------------------ */
/* Publicaciones programadas                                           */
/* ------------------------------------------------------------------ */

-- Un contenido "publicado" con `published_at` en el futuro está programado: no
-- tiene que verse hasta esa fecha. El sitio ya lo filtra en sus consultas; esto
-- aplica la misma regla en la base, para que tampoco se pueda leer con la clave
-- pública ni desde un sitio que todavía corra una versión anterior.
--
-- Los administradores siguen viendo todo por sus propias políticas.

drop policy if exists "lectura pública de contenidos publicados" on contents;
create policy "lectura pública de contenidos publicados"
  on contents for select
  to anon, authenticated
  using (status = 'published' and (published_at is null or published_at <= now()));

drop policy if exists "lectura pública de bloques publicados" on content_blocks;
create policy "lectura pública de bloques publicados"
  on content_blocks for select
  to anon, authenticated
  using (
    exists (
      select 1 from contents c
      where c.id = content_blocks.content_id
        and c.status = 'published'
        and (c.published_at is null or c.published_at <= now())
    )
  );
