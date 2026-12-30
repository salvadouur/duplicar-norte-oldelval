/**
 * Vista previa del backoffice: el editor abre el sitio dentro de un marco y le
 * pasa por mensaje lo que hay cargado, guardado o no.
 */

/** `name` del marco. Se conserva aunque se navegue adentro. */
export const NOMBRE_MARCO = "vista-previa";

export const MENSAJE_LISTA = "vista-previa:lista";
export const MENSAJE_CONTENIDO = "vista-previa:contenido";
export const MENSAJE_CERRAR = "vista-previa:cerrar";
/** Desde adentro del marco se pide pasar a la otra vista. */
export const MENSAJE_VISTA = "vista-previa:vista";

/** Las dos formas en que se ve un contenido en el sitio. */
export type Vista = "publicacion" | "serie";

/** ¿Esta página está corriendo dentro de la vista previa? */
export function enVistaPrevia(): boolean {
  return typeof window !== "undefined" && window.name === NOMBRE_MARCO;
}
