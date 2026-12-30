import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SeriePlayer from "@/components/serie/SeriePlayer";
import { getCatalogo } from "@/lib/content/repository";
import { videoDe } from "@/lib/content/sugerencias";
import SerieVacia from "./SerieVacia";

export const metadata: Metadata = {
  title: "Serie",
  description:
    "Videos sobre cómo se construye el Programa Duplicar Norte, uno atrás del otro.",
};

// Página cacheada: se sirve estática y se regenera como máximo una vez por
// minuto. Un cambio hecho en el backoffice se ve en el sitio en ese margen
// (y al instante en el deploy donde corre el propio backoffice, que además
// revalida a mano). Sin esto cada visita renderizaba y consultaba la base.
export const revalidate = 60;

export default async function SeriePage() {
  const contenidos = await getCatalogo();
  if (contenidos.length === 0) return <SerieVacia />;

  const primero = contenidos.find((c) => !c.locked && videoDe(c)) ?? contenidos[0];

  return (
    <div className="flex min-h-dvh flex-col bg-abyss lg:h-dvh lg:overflow-hidden">
      <SiteHeader activo="serie" variante="solido" />
      <SeriePlayer contenidos={contenidos} slugInicial={primero.slug} />
    </div>
  );
}
