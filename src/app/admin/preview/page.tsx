import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import VistaPrevia from "@/components/admin/VistaPrevia";
import { esAdmin } from "@/lib/content/admin";
import { getCatalogo } from "@/lib/content/repository";

/**
 * Lo que se ve dentro del marco de vista previa. Va fuera de `(panel)` para que
 * no salga con la barra del backoffice: tiene que verse como el sitio.
 */
export default async function VistaPreviaPage() {
  if (!(await esAdmin())) notFound();

  // El resto del sitio, para acompañar: la lista de la serie y los vecinos.
  const catalogo = await getCatalogo();

  return (
    <VistaPrevia
      encabezadoSerie={<SiteHeader activo="serie" variante="solido" />}
      encabezadoPublicacion={<SiteHeader activo="traza" variante="solido" />}
      catalogo={catalogo}
    />
  );
}
