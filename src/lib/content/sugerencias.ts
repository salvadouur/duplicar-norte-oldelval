import type { Content } from "@/lib/types";
import { isoACampoFecha } from "@/lib/format";

/**
 * Orden del sitio, para el carrusel, la serie y el anterior/siguiente: lo más
 * nuevo primero. Cuenta el día de publicación (hora de Argentina); entre los del
 * mismo día, que se suelen cargar en tanda, manda el campo "Orden", menor
 * primero. Los "Próximamente" van al final, porque todavía no se pueden ver.
 */
export function porNovedad(a: Content, b: Content): number {
  const dia = (c: Content) => isoACampoFecha(c.publishedAt).slice(0, 10);
  const hora = (c: Content) => Date.parse(c.publishedAt ?? "") || 0;
  return (
    Number(a.locked) - Number(b.locked) ||
    dia(b).localeCompare(dia(a)) ||
    a.orderIndex - b.orderIndex ||
    hora(b) - hora(a)
  );
}

/** El video de un contenido: el principal o, si no tiene, su primer bloque de video. */
export function videoDe(c: Content): string | null {
  if (c.vimeoId) return c.vimeoId;
  for (const b of c.blocks) if (b.type === "video" && b.data.vimeoId) return b.data.vimeoId;
  return null;
}

/**
 * El anterior y el siguiente de una publicación en la lista ya ordenada, dando
 * la vuelta y salteando los "Próximamente". `null` si no hay otro para ofrecer.
 */
export function vecinos(lista: Content[], slug: string) {
  const i = lista.findIndex((c) => c.slug === slug);
  const otros = i < 0 ? [] : [...lista.slice(i + 1), ...lista.slice(0, i)].filter((c) => !c.locked);
  return {
    // Con un solo vecino se ofrece una vez, como "siguiente".
    anterior: otros.length > 1 ? otros[otros.length - 1] : null,
    siguiente: otros[0] ?? null,
  };
}
