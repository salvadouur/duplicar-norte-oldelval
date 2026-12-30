import Link from "next/link";
import Cover from "@/components/Cover";
import Compartir from "@/components/Compartir";
import BlockRenderer, { bloqueCompleto } from "@/components/blocks/BlockRenderer";
import { formatDuracion } from "@/lib/format";
import { partirVimeoId } from "@/lib/vimeo";
import type { Block, Content } from "@/lib/types";

/**
 * La publicación completa, sin el encabezado del sitio. La usan la página
 * pública y la vista previa del backoffice: lo que se previsualiza es
 * exactamente lo que se publica.
 */
export default function FichaContenido({
  contenido,
  anterior,
  siguiente,
  alVerSerie,
}: {
  contenido: Content;
  anterior: Content | null;
  siguiente: Content | null;
  /** En la vista previa no se navega: el botón avisa al editor. */
  alVerSerie?: () => void;
}) {
  // Un bloque al que le falta el dato principal (fotos, URL, modelo 3D)
  // todavía no está listo para mostrarse: se omite en vez de dejar un aviso
  // de "falta cargar" a la vista de cualquier visitante.
  const { destacado, resto: restoCrudo } = separarDestacado(conVideoPrincipal(contenido));
  const resto = restoCrudo.filter(bloqueCompleto);

  return (
    <>
      <Hero contenido={contenido} alVerSerie={alVerSerie} />

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-12 md:px-8 md:py-16">
        {/* El primer video junto al texto de apertura: la lectura arranca con
            imagen y explicación a la vez, como en una ficha de obra. */}
        {destacado && (
          <section className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-12">
            <BlockRenderer bloque={destacado.video} contenido={contenido} />
            <div className="lg:pt-2">
              <p className="label-tech mb-3 text-cyan">Resumen operativo</p>
              <BlockRenderer bloque={destacado.texto} contenido={contenido} />
            </div>
          </section>
        )}

        {resto.map((bloque) => (
          <section key={bloque.id}>
            <BlockRenderer bloque={bloque} contenido={contenido} />
          </section>
        ))}
      </main>

      <PieDePublicacion anterior={anterior} siguiente={siguiente} />
    </>
  );
}

/* ------------------------------------------------------------------ */

function Hero({ contenido, alVerSerie }: { contenido: Content; alVerSerie?: () => void }) {
  const claseSerie =
    "group flex items-center gap-2.5 rounded-full border border-cyan/40 bg-cyan/10 px-4 py-2 transition-colors hover:border-cyan/70 hover:bg-cyan/15";
  const verSerie = (
    <>
      <svg viewBox="0 0 14 14" className="h-3 w-3 shrink-0" aria-hidden="true">
        <path d="M3.5 2v10l8.5-5z" fill="#3e9dc7" />
      </svg>
      <span className="label-tech text-[9px] text-white">Mirá la serie</span>
      <span className="label-tech text-[9px] text-cyan transition-transform duration-200 group-hover:translate-x-0.5">
        →
      </span>
    </>
  );

  const chips = [
    contenido.locationName,
    contenido.kp,
    contenido.durationSeconds ? `Video · ${formatDuracion(contenido.durationSeconds)}` : null,
  ].filter(Boolean) as string[];

  return (
    <header className="relative isolate flex min-h-[62svh] flex-col justify-end overflow-hidden md:min-h-[74svh]">
      <div className="absolute inset-0 -z-10">
        <Cover slug={contenido.slug} url={contenido.coverUrl} alt="" />
        {/* Velo generoso: cuando la portada sale de la miniatura de Vimeo suele
            traer la placa de título del video, y sin esto compite con el H1. */}
        <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/82 to-abyss/55" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 pb-12 md:px-8 md:pb-16">
        <div className="mb-4 flex items-center gap-3">
          <span className="h-px w-8 bg-cyan" />
          <span className="label-tech text-cyan">{contenido.locationName ?? "Traza"}</span>
        </div>

        <h1 className="max-w-3xl text-4xl leading-[1.05] font-bold tracking-tight text-balance text-ink md:text-6xl">
          {contenido.title}
        </h1>

        {contenido.subtitle && (
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft md:text-xl">
            {contenido.subtitle}
          </p>
        )}

        {chips.length > 0 && (
          <ul className="mt-7 flex flex-wrap gap-2">
            {chips.map((chip, i) => (
              <li
                key={i}
                className="label-tech rounded-full border border-line bg-abyss/60 px-3 py-1.5 text-ink-soft backdrop-blur"
              >
                {chip}
              </li>
            ))}
          </ul>
        )}

        {/* Acciones: la serie a un toque y el contenido listo para compartir. */}
        <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
          {alVerSerie ? (
            <button type="button" onClick={alVerSerie} className={claseSerie}>
              {verSerie}
            </button>
          ) : (
            <Link href={`/serie/${contenido.slug}`} className={claseSerie}>
              {verSerie}
            </Link>
          )}

          <Compartir ruta={`/contenido/${contenido.slug}`} titulo={contenido.title} />
        </div>
      </div>
    </header>
  );
}

/** Anterior y siguiente, siempre a mano mientras se lee. */
function PieDePublicacion({
  anterior,
  siguiente,
}: {
  anterior: Content | null;
  siguiente: Content | null;
}) {
  return (
    <footer className="pie-publicacion sticky bottom-0 z-20 border-t border-line bg-abyss/95 backdrop-blur">
      <nav
        aria-label="Publicaciones"
        className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 md:px-8"
      >
        {anterior ? <Vecino contenido={anterior} texto="← Anterior" /> : <span />}

        <Link
          href="/"
          className="label-tech rounded-full border border-line px-3.5 py-2 text-ink-faint transition-colors hover:border-cyan/50 hover:text-cyan"
        >
          Traza
        </Link>

        {siguiente ? <Vecino contenido={siguiente} texto="Siguiente →" derecha /> : <span />}
      </nav>
    </footer>
  );
}

function Vecino({
  contenido,
  texto,
  derecha = false,
}: {
  contenido: Content;
  texto: string;
  derecha?: boolean;
}) {
  return (
    <Link
      href={`/contenido/${contenido.slug}`}
      // En el celular el título no se ve: que igual se anuncie a dónde lleva.
      aria-label={`${derecha ? "Siguiente" : "Anterior"}: ${contenido.title}`}
      className={`group min-w-0 py-1 ${derecha ? "text-right" : ""}`}
    >
      <span className="label-tech block text-cyan">{texto}</span>
      <span className="mt-0.5 hidden truncate text-[13px] font-bold text-ink transition-colors group-hover:text-cyan sm:block">
        {contenido.title}
      </span>
    </Link>
  );
}

/**
 * El video principal abre la publicación, salvo que ya esté en un bloque: así no
 * se ve dos veces, y no desaparece porque se haya sumado otro video. Sin esto, el campo
 * "Video principal" del backoffice parece no hacer nada en los especiales —
 * pasó de verdad: se cargó el ID y la ficha salió sin video.
 */
function conVideoPrincipal(c: Content): Block[] {
  if (!c.vimeoId) return c.blocks;
  // Se compara el ID sin el hash: "123" y "123/abc" son el mismo video.
  const { id } = partirVimeoId(c.vimeoId);
  if (c.blocks.some((b) => b.type === "video" && partirVimeoId(b.data.vimeoId).id === id)) {
    return c.blocks;
  }
  return [
    {
      id: "video-principal",
      position: -1,
      type: "video",
      data: { vimeoId: c.vimeoId, posterUrl: c.coverUrl ?? "", caption: "" },
    },
    ...c.blocks,
  ];
}

/**
 * Si la publicación empieza con video + texto, se muestran apareados. Devuelve
 * ese par y el resto de los bloques en orden.
 */
function separarDestacado(bloques: Block[]): {
  destacado: { video: Block; texto: Block } | null;
  resto: Block[];
} {
  const [primero, segundo, ...cola] = bloques;
  if (primero?.type === "video" && segundo?.type === "text") {
    return { destacado: { video: primero, texto: segundo }, resto: cola };
  }
  return { destacado: null, resto: bloques };
}
