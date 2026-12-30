"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FichaContenido from "@/components/ficha/FichaContenido";
import SeriePlayer from "@/components/serie/SeriePlayer";
import { porNovedad, vecinos } from "@/lib/content/sugerencias";
import type { Content } from "@/lib/types";
import {
  MENSAJE_CERRAR,
  MENSAJE_CONTENIDO,
  MENSAJE_LISTA,
  MENSAJE_VISTA,
  type Vista,
} from "@/lib/vista-previa";

interface Props {
  encabezadoSerie: React.ReactNode;
  encabezadoPublicacion: React.ReactNode;
  catalogo: Content[];
}

/** Dibuja con las piezas del sitio el contenido que le manda el editor. */
export default function VistaPrevia({ encabezadoSerie, encabezadoPublicacion, catalogo }: Props) {
  const [contenido, setContenido] = useState<Content | null>(null);
  const [vista, setVista] = useState<Vista>("publicacion");
  const [suelta, setSuelta] = useState(false);

  // Al cambiar de vista se arranca desde arriba.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [vista]);

  useEffect(() => {
    // Abierta directamente, sin editor alrededor, no hay qué mostrar.
    if (window.parent === window) {
      setSuelta(true);
      return;
    }
    const alRecibir = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.tipo !== MENSAJE_CONTENIDO) return;
      setContenido(e.data.contenido as Content);
      setVista(e.data.vista as Vista);
    };
    // Con el foco dentro del marco, el editor no oye el teclado: se le avisa.
    // En captura, para ver el visor de fotos antes de que el Escape lo cierre.
    const alTecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector('[role="dialog"]')) return;
      window.parent.postMessage({ tipo: MENSAJE_CERRAR }, window.location.origin);
    };
    // Acá adentro los enlaces no navegan: llevarían al sitio publicado y la vista
    // previa dejaría de responder. Los que abren otra pestaña sí funcionan.
    const alClic = (e: MouseEvent) => {
      const enlace = (e.target as Element).closest("a[href]");
      if (enlace && enlace.getAttribute("target") !== "_blank") e.preventDefault();
    };
    window.addEventListener("click", alClic, true);
    window.addEventListener("keydown", alTecla, true);
    window.addEventListener("message", alRecibir);
    window.parent.postMessage({ tipo: MENSAJE_LISTA }, window.location.origin);
    return () => {
      window.removeEventListener("click", alClic, true);
      window.removeEventListener("keydown", alTecla, true);
      window.removeEventListener("message", alRecibir);
    };
  }, []);

  if (!contenido) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        {suelta ? (
          <p className="text-[14px] text-ink-soft">
            La vista previa se abre desde el editor.{" "}
            <Link href="/admin" className="text-cyan">
              Ir a los contenidos
            </Link>
          </p>
        ) : (
          <p className="label-tech text-ink-faint">Armando la vista previa…</p>
        )}
      </div>
    );
  }

  // El que se previsualiza reemplaza a su versión publicada, si la tiene.
  const lista = [
    ...catalogo.filter((c) => c.id !== contenido.id && c.slug !== contenido.slug),
    contenido,
  ].sort(porNovedad);
  const pedir = (otra: Vista) =>
    window.parent.postMessage({ tipo: MENSAJE_VISTA, vista: otra }, window.location.origin);

  if (vista === "serie") {
    return (
      <div className="flex min-h-dvh flex-col bg-abyss lg:h-dvh lg:overflow-hidden">
        {encabezadoSerie}
        <SeriePlayer
          contenidos={lista}
          slugInicial={contenido.slug}
          alVerPublicacion={() => pedir("publicacion")}
        />
      </div>
    );
  }

  const { anterior, siguiente } = vecinos(lista, contenido.slug);

  return (
    <div className="min-h-dvh bg-abyss">
      {encabezadoPublicacion}
      <FichaContenido
        contenido={contenido}
        anterior={anterior}
        siguiente={siguiente}
        alVerSerie={() => pedir("serie")}
      />
    </div>
  );
}
