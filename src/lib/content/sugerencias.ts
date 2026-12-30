import type { Content } from "@/lib/types";

/**
 * Orden de la serie: lo más nuevo primero. Los "Próximamente" van al final,
 * porque todavía no se pueden ver.
 */
export function porNovedad(a: Content, b: Content): number {
  const fecha = (c: Content) => Date.parse(c.publishedAt ?? "") || 0;
  return Number(a.locked) - Number(b.locked) || fecha(b) - fecha(a) || a.orderIndex - b.orderIndex;
}

/**
 * El "Próximo especial" del pie de la ficha: el que sigue en la lista, dando la
 * vuelta, salteando los "Próximamente". `null` si no hay otro para ofrecer.
 */
export function especialSiguiente(lista: Content[], slug: string): Content | null {
  const i = lista.findIndex((c) => c.slug === slug);
  if (i < 0) return null;
  return [...lista.slice(i + 1), ...lista.slice(0, i)].find((c) => !c.locked) ?? null;
}

/**
 * El puente entre los dos tipos de contenido.
 *
 * Quien termina de ver un simple de un minuto sobre curvado debería poder
 * saltar al especial georreferenciado que cuenta esa misma etapa en detalle.
 * Sin esto, los dos formatos quedan como dos sitios distintos.
 *
 * El puntaje es deliberadamente simple —etiquetas y lugar compartidos— porque
 * con este volumen de material cualquier cosa más elaborada sería precisión
 * falsa. Cuando haya cientos de videos y datos de reproducción, este es el
 * único archivo que hay que cambiar.
 */
export function especialRelacionado(actual: Content, especiales: Content[]): Content | null {
  const puntaje = (otro: Content) => {
    const etiquetas = otro.tags.filter(
      (t) => actual.tags.includes(t) && t !== "serie",
    ).length;
    const mismoLugar = otro.locationName && otro.locationName === actual.locationName ? 4 : 0;
    return etiquetas * 3 + mismoLugar;
  };

  // Un "Próximamente" no se sugiere: todavía no hay nada para ver.
  const visibles = especiales.filter((e) => !e.locked);

  const mejor = visibles
    .map((e) => ({ e, p: puntaje(e) }))
    .filter((x) => x.p > 0)
    .sort((a, b) => b.p - a.p)[0];

  if (mejor) return mejor.e;

  // Sin afinidad clara, se sugiere igual: la sugerencia rota con el orden del
  // simple, así no todos los videos empujan al mismo especial.
  if (visibles.length === 0) return null;
  return visibles[Math.abs(actual.orderIndex) % visibles.length];
}
