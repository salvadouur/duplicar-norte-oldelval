/**
 * Vista previa del backoffice: el editor abre el sitio dentro de un marco y le
 * pasa por mensaje lo que hay cargado, guardado o no.
 */

/** `name` del marco. Se conserva aunque se navegue adentro. */
export const NOMBRE_MARCO = "vista-previa";

export const MENSAJE_LISTA = "vista-previa:lista";
export const MENSAJE_CONTENIDO = "vista-previa:contenido";
export const MENSAJE_CERRAR = "vista-previa:cerrar";

/** ¿Esta página está corriendo dentro de la vista previa? */
export function enVistaPrevia(): boolean {
  return typeof window !== "undefined" && window.name === NOMBRE_MARCO;
}
