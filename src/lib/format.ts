/** Formateo compartido. Todo en es-AR, con zona horaria fija (la de Argentina)
 *  para que el servidor y el cliente rindan exactamente el mismo texto (si no,
 *  React se queja de hydration mismatch). */

export function formatDuracion(segundos: number | null | undefined): string {
  if (!segundos || segundos <= 0) return "—";
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

const fechaCorta = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "America/Argentina/Buenos_Aires",
});

export function formatFecha(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return fechaCorta.format(d).replace(".", "");
}

/** ¿Tiene fecha de publicación que todavía no llegó? */
export function estaProgramado(iso: string | null | undefined): boolean {
  return Boolean(iso) && Date.parse(iso as string) > Date.now();
}

/* El campo `datetime-local` no lleva zona horaria. Se fija la de Argentina
   (UTC-3, sin horario de verano) para que la hora escrita signifique lo mismo
   la cargue quien la cargue y donde corra el servidor. */
const DESFASE_AR_MS = 3 * 60 * 60 * 1000;

export function isoACampoFecha(iso: string | null | undefined): string {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? "" : new Date(t - DESFASE_AR_MS).toISOString().slice(0, 16);
}

export function campoFechaAIso(valor: string): string | null {
  const t = valor ? Date.parse(`${valor}:00-03:00`) : NaN;
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** "5 ene 2027, 09:00", en hora de Argentina. */
export function formatFechaHora(iso: string | null | undefined): string {
  if (!iso || Number.isNaN(Date.parse(iso))) return "";
  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(iso));
}

export function formatKm(km: number): string {
  return `KP ${Math.round(km).toString().padStart(3, "0")}`;
}

/** Slug con acentos plegados, para generar URLs desde el backoffice. */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/**
 * Gradiente determinístico a partir del slug. Se usa como portada cuando un
 * contenido todavía no tiene imagen cargada: es preferible a un rectángulo
 * vacío o a una imagen rota.
 */
export function gradienteDeSlug(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) | 0;
  const h = Math.abs(hash) % 60; // franja azul–cyan
  return `linear-gradient(140deg, hsl(${200 + h * 0.3} 55% 16%), hsl(${196 + h * 0.5} 70% 9%))`;
}
