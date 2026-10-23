/**
 * Nombres con los que se muestran los dominios que escriben en esta base. Un
 * dominio que no esté acá se muestra tal cual; sumar uno nuevo (por ejemplo, el
 * servidor propio de Oldelval) es agregar una línea.
 */
const NOMBRES: Record<string, string> = {
  "duplicar-norte-eight.vercel.app": "Sitio oficial",
  "duplicar-norte-oldelval.vercel.app": "Nuestro Vercel",
};

export function nombreSitio(host: string): string {
  if (!host) return "Sin dato";
  return NOMBRES[host] ?? host;
}
