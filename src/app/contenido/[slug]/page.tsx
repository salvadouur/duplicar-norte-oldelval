import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import FichaContenido from "@/components/ficha/FichaContenido";
import { getCatalogo, getContentBySlug } from "@/lib/content/repository";
import { vecinos } from "@/lib/content/sugerencias";

export async function generateMetadata(props: PageProps<"/contenido/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const contenido = await getContentBySlug(slug);
  if (!contenido) return { title: "Contenido no encontrado" };

  return {
    title: contenido.title,
    description: contenido.summary ?? contenido.subtitle ?? undefined,
    openGraph: {
      title: contenido.title,
      description: contenido.summary ?? undefined,
      images: contenido.coverUrl ? [contenido.coverUrl] : undefined,
    },
  };
}

// Página cacheada: se sirve estática y se regenera como máximo una vez por
// minuto. Un cambio hecho en el backoffice se ve en el sitio en ese margen
// (y al instante en el deploy donde corre el propio backoffice, que además
// revalida a mano). Sin esto cada visita renderizaba y consultaba la base.
export const revalidate = 60;

// Se pregeneran al compilar; las que se publiquen después se generan en la
// primera visita y quedan cacheadas igual (dynamicParams por defecto).
export async function generateStaticParams() {
  return (await getCatalogo()).map((c) => ({ slug: c.slug }));
}

export default async function PublicacionPage(props: PageProps<"/contenido/[slug]">) {
  const { slug } = await props.params;
  const contenido = await getContentBySlug(slug);
  if (!contenido) notFound();

  const { anterior, siguiente } = vecinos(await getCatalogo(), slug);

  return (
    <div className="min-h-dvh bg-abyss">
      {/* La publicación se abre desde el mapa: el conmutador queda en TRAZA. */}
      <SiteHeader variante="solido" activo="traza" />

      <FichaContenido contenido={contenido} anterior={anterior} siguiente={siguiente} />
    </div>
  );
}
