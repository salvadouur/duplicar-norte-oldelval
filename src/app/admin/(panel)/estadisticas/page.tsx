import Link from "next/link";
import { clienteAdmin } from "@/lib/content/admin";
import Panel, { type Resumen } from "./Panel";
import { nombreSitio } from "./sitios";

const RANGOS = [
  { dias: 7, texto: "7 días" },
  { dias: 30, texto: "30 días" },
  { dias: 90, texto: "90 días" },
] as const;

const claseTab = (activo: boolean) =>
  `label-tech rounded px-3 py-2 transition-colors ${
    activo ? "bg-cyan/10 text-cyan" : "text-ink-faint hover:text-ink-soft"
  }`;

export default async function EstadisticasPage(props: PageProps<"/admin/estadisticas">) {
  const { dias: pedido, sitio: pedidoSitio } = await props.searchParams;
  const dias = RANGOS.find((r) => String(r.dias) === pedido)?.dias ?? 30;
  const sitio = typeof pedidoSitio === "string" && pedidoSitio ? pedidoSitio : null;

  const supabase = await clienteAdmin();
  // Sin `sitio`, la llamada es la misma de siempre: sigue andando aunque la
  // base todavía no tenga la migración 0004.
  const { data, error } = await supabase.rpc(
    "analytics_resumen",
    sitio ? { dias, sitio } : { dias },
  );
  const resumen = (data ?? null) as Resumen | null;

  const href = (d: number, s: string | null) =>
    `/admin/estadisticas?dias=${d}${s ? `&sitio=${encodeURIComponent(s)}` : ""}`;

  // Solo los dominios con nombre: los eventos viejos, sin dominio, no se pueden filtrar.
  const sitios = (resumen?.sitios ?? []).filter((s) => s.k);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Estadísticas</h1>

        <div className="flex flex-wrap items-center gap-3">
          {sitios.length > 0 && (
            <nav aria-label="Sitio" className="flex items-center gap-1 rounded-lg border border-line p-1">
              <Link href={href(dias, null)} aria-current={!sitio ? "page" : undefined} className={claseTab(!sitio)}>
                Todos
              </Link>
              {sitios.map((s) => (
                <Link
                  key={s.k}
                  href={href(dias, s.k)}
                  title={s.k}
                  aria-current={sitio === s.k ? "page" : undefined}
                  className={claseTab(sitio === s.k)}
                >
                  {nombreSitio(s.k)}
                </Link>
              ))}
            </nav>
          )}

          <nav aria-label="Período" className="flex items-center gap-1 rounded-lg border border-line p-1">
            {RANGOS.map((r) => (
              <Link
                key={r.dias}
                href={href(r.dias, sitio)}
                aria-current={r.dias === dias ? "page" : undefined}
                className={claseTab(r.dias === dias)}
              >
                {r.texto}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {error || !resumen ? (
        <p className="rounded-lg border border-amber/40 bg-amber/10 px-4 py-3 text-[13px] leading-relaxed text-amber">
          No se pudieron leer las estadísticas: {error?.message ?? "sin datos"}. Si es la primera
          vez, falta correr <code>supabase/migrations/0002_analytics.sql</code> en la base; para
          filtrar por sitio, también <code>0004_analytics_sitio.sql</code>.
        </p>
      ) : (
        <Panel datos={resumen} />
      )}
    </main>
  );
}
