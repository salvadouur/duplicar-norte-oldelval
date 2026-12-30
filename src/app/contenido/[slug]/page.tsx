import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import FichaContenido from "@/components/ficha/FichaContenido";
import { getContentBySlug, getEspeciales } from "@/lib/content/repository";
import { especialSiguiente } from "@/lib/content/sugerencias";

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
  return (await getEspeciales()).map((c) => ({ slug: c.slug }));
}

export default async function PublicacionPage(props: PageProps<"/contenido/[slug]">) {
  const { slug } = await props.params;
  const contenido = await getContentBySlug(slug);
  if (!contenido) notFound();

  const siguiente = especialSiguiente(await getEspeciales(), slug);

  return (
    <div className="min-h-dvh bg-abyss">
      {/* La ficha de un especial es parte del modo Serie: el conmutador queda
          en SERIE y deja TRAZA a un clic para volver al mapa. */}
      <SiteHeader variante="solido" activo="serie" />

      <FichaContenido contenido={contenido} siguiente={siguiente} />
    </div>
  );
}
