"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import Cover from "@/components/Cover";
import { hrefDeContenido } from "@/components/rail/ContentCard";
import type { MappedContent } from "@/lib/types";

interface Props {
  contenido: MappedContent;
  /** Posición del punto en píxeles de pantalla, ya proyectada por el mapa. */
  x: number;
  y: number;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const ANCHO = 284;

/* El punto del mapa es un botón de 48 px corrido 16 hacia arriba: ocupa desde
   40 px sobre la coordenada hasta 8 por debajo. La ficha tiene que quedar fuera
   de esa franja: si lo pisa, el mouse pasa del punto a la ficha, el punto la
   cierra, vuelve a quedar libre, la abre de nuevo... y titila. */
const SOBRE_EL_PUNTO = 44;
const BAJO_EL_PUNTO = 12;
/** Alto del encabezado, que se dibuja por encima de la ficha. */
const ENCABEZADO = 96;
const MARGEN = 8;

/**
 * Ficha que asoma al posar el mouse sobre un punto de la traza.
 *
 * Sin botones: la tarjeta entera es el enlace. Se ancla al punto y se voltea
 * sola cuando quedaría fuera del viewport.
 */
export default function MapHoverCard({ contenido, x, y, onMouseEnter, onMouseLeave }: Props) {
  const ficha = useRef<HTMLDivElement>(null);
  const [altoFicha, setAltoFicha] = useState(290);

  useLayoutEffect(() => {
    if (ficha.current) setAltoFicha(ficha.current.offsetHeight);
  }, [contenido]);

  const ancho = typeof window !== "undefined" ? window.innerWidth : 1280;
  const alto = typeof window !== "undefined" ? window.innerHeight : 800;

  // Va arriba del punto; si ahí no entra y abajo hay más lugar, va abajo.
  const lugarArriba = y - SOBRE_EL_PUNTO - ENCABEZADO;
  const lugarAbajo = alto - y - BAJO_EL_PUNTO - MARGEN;
  const debajo = altoFicha > lugarArriba && lugarAbajo > lugarArriba;

  // A lo ancho alcanza con no salirse: como está separada en vertical, correrla
  // al costado nunca la pone encima del punto.
  const left = Math.max(MARGEN, Math.min(x - ANCHO / 2, ancho - ANCHO - MARGEN));
  const top = debajo ? y + BAJO_EL_PUNTO : undefined;
  const bottom = debajo ? undefined : alto - y + SOBRE_EL_PUNTO;

  const esEspecial = contenido.type === "especial";
  const bloqueado = contenido.locked;

  const cuerpo = (
    <>
      <div className="relative aspect-video">
        <Cover
          slug={contenido.slug}
          url={contenido.coverUrl}
          alt={contenido.title}
          className={bloqueado ? "grayscale" : ""}
          etiqueta={contenido.locationName}
          tamanoVimeo="640"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-abyss/95 to-transparent" />
        {contenido.kp && !bloqueado && (
          <span className="label-tech absolute top-2.5 left-2.5 rounded bg-abyss/80 px-2 py-1 text-[9px] text-cyan">
            {contenido.kp}
          </span>
        )}
      </div>

      <div className="space-y-1.5 p-3.5">
        <p className={`label-tech ${bloqueado ? "text-ink-faint" : esEspecial ? "text-cyan" : "text-gris"}`}>
          {bloqueado ? "Próximamente" : esEspecial ? "Especial" : "Serie"}
        </p>
        <h3 className="text-[15px] leading-snug font-bold text-ink">{contenido.title}</h3>
        {contenido.summary && (
          <p className="line-clamp-3 text-[12.5px] leading-relaxed font-normal text-ink-soft">
            {contenido.summary}
          </p>
        )}
      </div>
    </>
  );

  return (
    <div
      ref={ficha}
      className="aparece pointer-events-auto absolute z-30"
      style={{ left, top, bottom, width: ANCHO }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="glass overflow-hidden">
        {bloqueado ? (
          <div className="opacity-80">{cuerpo}</div>
        ) : (
          <Link href={hrefDeContenido(contenido)} className="block">
            {cuerpo}
          </Link>
        )}
      </div>
    </div>
  );
}
