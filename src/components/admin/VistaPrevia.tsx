"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FichaContenido from "@/components/ficha/FichaContenido";
import SeriePlayer from "@/components/serie/SeriePlayer";
import { especialSiguiente, porNovedad } from "@/lib/content/sugerencias";
import type { Content } from "@/lib/types";
import { MENSAJE_CERRAR, MENSAJE_CONTENIDO, MENSAJE_LISTA } from "@/lib/vista-previa";

interface Props {
  encabezado: React.ReactNode;
  serie: Content[];
  especiales: Content[];
}

/** Dibuja con las piezas del sitio el contenido que le manda el editor. */
export default function VistaPrevia({ encabezado, serie, especiales }: Props) {
  const [contenido, setContenido] = useState<Content | null>(null);
  const [suelta, setSuelta] = useState(false);

  useEffect(() => {
    // Abierta directamente, sin editor alrededor, no hay qué mostrar.
    if (window.parent === window) {
      setSuelta(true);
      return;
    }
    const alRecibir = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.tipo !== MENSAJE_CONTENIDO) return;
      setContenido(e.data.contenido as Content);
    };
    // Con el foco dentro del marco, el editor no oye el teclado: se le avisa.
    // En captura, para ver el visor de fotos antes de que el Escape lo cierre.
    const alTecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector('[role="dialog"]')) return;
      window.parent.postMessage({ tipo: MENSAJE_CERRAR }, window.location.origin);
    };
    window.addEventListener("keydown", alTecla, true);
    window.addEventListener("message", alRecibir);
    window.parent.postMessage({ tipo: MENSAJE_LISTA }, window.location.origin);
    return () => {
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
  const otros = (lista: Content[]) =>
    lista.filter((c) => c.id !== contenido.id && c.slug !== contenido.slug);

  if (contenido.type === "simple") {
    return (
      <div className="flex min-h-dvh flex-col bg-abyss lg:h-dvh lg:overflow-hidden">
        {encabezado}
        <SeriePlayer
          simples={[...otros(serie), contenido].sort(porNovedad)}
          especiales={otros(especiales)}
          slugInicial={contenido.slug}
        />
      </div>
    );
  }

  const lista = [...otros(especiales), contenido].sort((a, b) => a.orderIndex - b.orderIndex);
  const siguiente = especialSiguiente(lista, contenido.slug);

  return (
    <div className="min-h-dvh bg-abyss">
      {encabezado}
      <FichaContenido contenido={contenido} siguiente={siguiente} />
    </div>
  );
}
