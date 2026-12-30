"use client";

import { useEffect, useRef, useState } from "react";
import type { Content } from "@/lib/types";
import {
  MENSAJE_CERRAR,
  MENSAJE_CONTENIDO,
  MENSAJE_LISTA,
  NOMBRE_MARCO,
} from "@/lib/vista-previa";

interface Props {
  contenido: Content;
  /** Algo que conviene saber y que la vista no muestra. */
  nota?: string | null;
  onCerrar: () => void;
  src?: string;
}

/**
 * La vista previa a pantalla completa, encima del editor. El editor queda
 * montado debajo: al volver está todo como se dejó, sin guardar incluido.
 */
export default function PanelVistaPrevia({
  contenido,
  nota,
  onCerrar,
  src = "/admin/preview",
}: Props) {
  const marco = useRef<HTMLIFrameElement>(null);
  const [celular, setCelular] = useState(false);

  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      const destino = marco.current?.contentWindow;
      if (!destino || e.source !== destino || e.origin !== window.location.origin) return;
      if (e.data?.tipo === MENSAJE_CERRAR) onCerrar();
      if (e.data?.tipo !== MENSAJE_LISTA) return;
      destino.postMessage({ tipo: MENSAJE_CONTENIDO, contenido }, window.location.origin);
    };
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
    };
    window.addEventListener("message", alRecibir);
    window.addEventListener("keydown", alTecla);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("message", alRecibir);
      window.removeEventListener("keydown", alTecla);
      document.body.style.overflow = previo;
    };
  }, [contenido, onCerrar]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa"
      className="fixed inset-0 z-[60] flex flex-col bg-abyss"
    >
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-cyan/40 bg-surface px-4 py-3">
        <button
          type="button"
          onClick={onCerrar}
          autoFocus
          className="label-tech rounded-lg bg-cyan px-4 py-2.5 text-abyss transition-opacity hover:opacity-90"
        >
          ← Volver al editor
        </button>
        <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink-soft">
          <span className="font-bold text-ink">Vista previa</span> · así se vería publicado, con lo
          que hay en el editor, guardado o no. Acá los botones de compartir no funcionan.
          {nota && <span className="block text-amber">{nota}</span>}
        </p>
        <div className="hidden gap-1 sm:flex" role="group" aria-label="Tamaño">
          {[false, true].map((esCelular) => (
            <button
              key={String(esCelular)}
              type="button"
              onClick={() => setCelular(esCelular)}
              aria-pressed={celular === esCelular}
              className={`label-tech rounded-lg border px-3 py-2 transition-colors ${
                celular === esCelular
                  ? "border-cyan/60 bg-cyan/10 text-cyan"
                  : "border-line text-ink-faint hover:text-cyan"
              }`}
            >
              {esCelular ? "Celular" : "Compu"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 justify-center">
        <iframe
          ref={marco}
          name={NOMBRE_MARCO}
          src={src}
          title="Vista previa del contenido"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          className={`h-full ${celular ? "w-[390px] max-w-full border-x border-line" : "w-full"}`}
        />
      </div>
    </div>
  );
}
