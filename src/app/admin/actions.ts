"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clienteAdmin, esAdmin, usuarioActual } from "@/lib/content/admin";
import { contenidoSchema, type BloqueInput, type ContenidoInput } from "@/lib/content/schema";
import { portadaUsable } from "@/lib/content/repository";
import { estaProgramado, slugify } from "@/lib/format";
import type { Block, Content } from "@/lib/types";
import { completarDesdeVimeo } from "@/lib/vimeo-server";

export interface Resultado {
  ok: boolean;
  mensaje?: string;
  /** Errores por campo, para pintarlos junto al input. */
  errores?: Record<string, string>;
  id?: string;
  /** La fecha de publicación que quedó guardada. */
  publishedAt?: string | null;
}

/**
 * Toda Server Action verifica sesión y habilitación por su cuenta.
 *
 * No alcanza con el guard del proxy: las actions se pueden invocar con un POST
 * directo, sin pasar por la navegación que el proxy filtra. Y no alcanza con
 * estar autenticado: Supabase acepta altas con la clave pública, así que la
 * habilitación tiene que ser explícita.
 */
async function exigirAdmin() {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/admin/login");
  if (!(await esAdmin())) {
    throw new Error("Este usuario no está habilitado para administrar el sitio.");
  }
  return usuario;
}

/** Refresca todo lo que puede haber cambiado al tocar un contenido. */
function revalidarSitio() {
  revalidatePath("/");
  revalidatePath("/serie");
  revalidatePath("/admin");
  // Cada publicación y cada página de la serie muestran también otros
  // contenidos (anterior y siguiente, la lista): se refrescan todas.
  revalidatePath("/contenido/[slug]", "page");
  revalidatePath("/serie/[slug]", "page");
}

const FALTA_PUNTO = "Para publicar, marcá el punto en el mapa";

/**
 * Lo nuevo necesita punto para publicarse. Lo que ya estuvo publicado sin punto
 * se puede seguir editando mientras se lo va ubicando.
 */
function yaEstuvoPublicado(previo: { status: string; published_at: string | null } | null) {
  if (!previo) return false;
  return (
    previo.status === "published" ||
    Boolean(previo.published_at && !estaProgramado(previo.published_at))
  );
}

/* ------------------------------------------------------------------ */
/* Contenidos                                                          */
/* ------------------------------------------------------------------ */

export async function guardarContenido(input: ContenidoInput): Promise<Resultado> {
  await exigirAdmin();

  const parsed = contenidoSchema.safeParse(input);
  if (!parsed.success) {
    const errores: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const campo = issue.path.join(".") || "_";
      errores[campo] ??= issue.message;
    }
    return { ok: false, mensaje: "Revisá los campos marcados", errores };
  }

  const c = parsed.data;
  const supabase = await clienteAdmin();

  // Lo que ya está guardado decide dos cosas: si se puede publicar sin punto y
  // qué fecha conserva un borrador.
  let previo: { status: string; published_at: string | null } | null = null;
  if (c.id) {
    const { data, error } = await supabase
      .from("contents")
      .select("status, published_at")
      .eq("id", c.id)
      .single();
    if (error) return { ok: false, mensaje: error.message };
    previo = data;
  }

  const sinPunto = c.lat === null || c.lat === undefined;
  if (c.status === "published" && sinPunto && !yaEstuvoPublicado(previo)) {
    return { ok: false, mensaje: FALTA_PUNTO, errores: { lat: FALTA_PUNTO } };
  }

  const fila = {
    slug: c.slug,
    type: c.type,
    status: c.status,
    locked: c.locked,
    title: c.title,
    subtitle: c.subtitle || null,
    summary: c.summary || null,
    cover_url: c.coverUrl || null,
    vimeo_id: c.vimeoId || null,
    duration_seconds: c.durationSeconds ?? null,
    location_name: c.locationName || null,
    kp: c.kp || null,
    lat: c.lat ?? null,
    lng: c.lng ?? null,
    tags: c.tags,
    order_index: c.orderIndex,
    // Se estampa la fecha en la primera publicación y no se vuelve a tocar:
    // republicar no debería mover el contenido al tope de "últimas". Un borrador
    // conserva la que tenía: la del formulario no cuenta, porque con una fecha
    // pasada quedaría como ya publicado y se saltearía la exigencia del punto.
    published_at:
      c.status === "published"
        ? (c.publishedAt ?? new Date().toISOString())
        : (previo?.published_at ?? null),
  };

  const { data, error } = c.id
    ? await supabase.from("contents").update(fila).eq("id", c.id).select("id").single()
    : await supabase.from("contents").insert(fila).select("id").single();

  if (error) {
    const duplicado = error.code === "23505";
    return {
      ok: false,
      mensaje: duplicado ? `Ya existe un contenido con el slug "${c.slug}"` : error.message,
      errores: duplicado ? { slug: "Este slug ya está en uso" } : undefined,
    };
  }

  const contenidoId = data.id as string;

  // Los bloques se reemplazan enteros: es más simple y más predecible que
  // reconciliar altas, bajas y reordenamientos uno por uno.
  const { error: errorBorrado } = await supabase
    .from("content_blocks")
    .delete()
    .eq("content_id", contenidoId);
  if (errorBorrado) return { ok: false, mensaje: errorBorrado.message };

  if (c.blocks.length > 0) {
    const { error: errorBloques } = await supabase.from("content_blocks").insert(
      c.blocks.map((b, i) => ({
        content_id: contenidoId,
        type: b.type,
        position: i,
        data: b.data,
      })),
    );
    if (errorBloques) return { ok: false, mensaje: errorBloques.message };
  }

  revalidarSitio();
  return { ok: true, id: contenidoId, publishedAt: fila.published_at, mensaje: "Guardado" };
}

/** Saca lo que todavía está vacío, para que no dibuje huecos ni imágenes rotas. */
function sinVacios(b: BloqueInput): BloqueInput | null {
  switch (b.type) {
    case "video":
      return b.data.vimeoId ? b : null;
    case "text":
      return b.data.body || b.data.heading ? b : null;
    case "gallery":
      return { ...b, data: { ...b.data, images: b.data.images.filter((i) => i.url) } };
    case "stats":
      return { ...b, data: { items: b.data.items.filter((i) => i.label || i.value) } };
    case "steps":
      return { ...b, data: { ...b.data, items: b.data.items.filter((i) => i.title || i.body) } };
    default:
      return b;
  }
}

/**
 * Arma, con lo que hay en el editor (guardado o no), el contenido tal como se
 * vería publicado. No escribe nada en la base.
 */
export async function prepararVistaPrevia(form: ContenidoInput): Promise<Content> {
  await exigirAdmin();

  const [completo] = await completarDesdeVimeo([
    {
      id: form.id ?? "vista-previa",
      slug: form.slug || slugify(form.title) || "vista-previa",
      type: form.type,
      status: "published",
      // Un bloqueado se previsualiza como se verá al liberarlo.
      locked: false,
      title: form.title || "Sin título",
      subtitle: form.subtitle || null,
      summary: form.summary || null,
      coverUrl: portadaUsable(form.coverUrl || null),
      vimeoId: form.vimeoId || null,
      durationSeconds: form.durationSeconds ?? null,
      locationName: form.locationName || null,
      kp: form.kp || null,
      lat: form.lat ?? null,
      lng: form.lng ?? null,
      tags: form.tags,
      orderIndex: form.orderIndex,
      publishedAt: form.publishedAt ?? new Date().toISOString(),
      blocks: form.blocks
        .map(sinVacios)
        .filter((b): b is BloqueInput => b !== null)
        .map((b, i) => ({ id: `vista-previa-${i}`, type: b.type, position: i, data: b.data }) as Block),
    },
  ]);
  return completo;
}

export async function cambiarEstado(
  id: string,
  status: "draft" | "published",
): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await clienteAdmin();

  const { data: actual, error: errorLectura } = await supabase
    .from("contents")
    .select("status, published_at, lat")
    .eq("id", id)
    .single();
  if (errorLectura) return { ok: false, mensaje: errorLectura.message };

  if (status === "published" && actual?.lat === null && !yaEstuvoPublicado(actual)) {
    return { ok: false, mensaje: `${FALTA_PUNTO}. Se marca desde Editar.` };
  }

  const { error } = await supabase
    .from("contents")
    .update({
      status,
      published_at:
        status === "published" ? (actual?.published_at ?? new Date().toISOString()) : actual?.published_at,
    })
    .eq("id", id);

  if (error) return { ok: false, mensaje: error.message };

  revalidarSitio();
  return { ok: true, mensaje: status === "published" ? "Publicado" : "Pasado a borrador" };
}

export async function borrarContenido(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await clienteAdmin();

  const { error } = await supabase.from("contents").delete().eq("id", id);
  if (error) return { ok: false, mensaje: error.message };

  revalidarSitio();
  return { ok: true, mensaje: "Contenido eliminado" };
}

/* ------------------------------------------------------------------ */
/* Filas del carrusel                                                  */
/* ------------------------------------------------------------------ */

export async function guardarFila(fila: {
  id?: string;
  slug: string;
  title: string;
  orderIndex: number;
  visible: boolean;
}): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await clienteAdmin();

  const payload = {
    slug: fila.slug,
    title: fila.title,
    order_index: fila.orderIndex,
    visible: fila.visible,
  };

  const { error } = fila.id
    ? await supabase.from("rails").update(payload).eq("id", fila.id)
    : await supabase.from("rails").insert(payload);

  if (error) return { ok: false, mensaje: error.message };

  revalidatePath("/");
  revalidatePath("/admin/carrusel");
  return { ok: true, mensaje: "Fila guardada" };
}

export async function borrarFila(id: string): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await clienteAdmin();
  const { error } = await supabase.from("rails").delete().eq("id", id);
  if (error) return { ok: false, mensaje: error.message };

  revalidatePath("/");
  revalidatePath("/admin/carrusel");
  return { ok: true, mensaje: "Fila eliminada" };
}

/** Reemplaza los ítems de una fila, en el orden recibido. */
export async function guardarItemsDeFila(
  railId: string,
  contentIds: string[],
): Promise<Resultado> {
  await exigirAdmin();
  const supabase = await clienteAdmin();

  const { error: errorBorrado } = await supabase
    .from("rail_items")
    .delete()
    .eq("rail_id", railId);
  if (errorBorrado) return { ok: false, mensaje: errorBorrado.message };

  if (contentIds.length > 0) {
    const { error } = await supabase.from("rail_items").insert(
      contentIds.map((content_id, position) => ({ rail_id: railId, content_id, position })),
    );
    if (error) return { ok: false, mensaje: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin/carrusel");
  return { ok: true, mensaje: "Fila actualizada" };
}

/* ------------------------------------------------------------------ */
/* Sesión                                                              */
/* ------------------------------------------------------------------ */

export async function cerrarSesion() {
  const supabase = await clienteAdmin();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
