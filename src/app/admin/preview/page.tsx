import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import VistaPrevia from "@/components/admin/VistaPrevia";
import { esAdmin } from "@/lib/content/admin";
import { getEspeciales, getSerie } from "@/lib/content/repository";

/**
 * Lo que se ve dentro del marco de vista previa. Va fuera de `(panel)` para que
 * no salga con la barra del backoffice: tiene que verse como el sitio.
 */
export default async function VistaPreviaPage() {
  if (!(await esAdmin())) notFound();

  // El resto del sitio, para acompañar: la lista de la serie y el "próximo".
  const [serie, especiales] = await Promise.all([getSerie(), getEspeciales()]);

  return (
    <VistaPrevia
      encabezado={<SiteHeader activo="serie" variante="solido" />}
      serie={serie}
      especiales={especiales}
    />
  );
}
