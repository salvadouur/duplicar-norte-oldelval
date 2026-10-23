import Link from "next/link";
import { clienteAdmin } from "@/lib/content/admin";
import Panel, { type Resumen } from "./Panel";

const RANGOS = [
  { dias: 7, texto: "7 días" },
  { dias: 30, texto: "30 días" },
  { dias: 90, texto: "90 días" },
] as const;

export default async function EstadisticasPage(props: PageProps<"/admin/estadisticas">) {
  const { dias: pedido } = await props.searchParams;
  const dias = RANGOS.find((r) => String(r.dias) === pedido)?.dias ?? 30;

  const supabase = await clienteAdmin();
  const { data, error } = await supabase.rpc("analytics_resumen", { dias });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Estadísticas</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-soft">
            Quién entra al sitio, desde dónde y qué hace. Cuenta las visitas de todos los
            deploys que comparten esta base de datos. No guarda IPs ni usa cookies.
          </p>
        </div>

        <nav aria-label="Período" className="flex items-center gap-1 rounded-lg border border-line p-1">
          {RANGOS.map((r) => (
            <Link
              key={r.dias}
              href={`/admin/estadisticas?dias=${r.dias}`}
              aria-current={r.dias === dias ? "page" : undefined}
              className={`label-tech rounded px-3 py-2 transition-colors ${
                r.dias === dias ? "bg-cyan/10 text-cyan" : "text-ink-faint hover:text-ink-soft"
              }`}
            >
              {r.texto}
            </Link>
          ))}
        </nav>
      </header>

      {error || !data ? (
        <p className="rounded-lg border border-amber/40 bg-amber/10 px-4 py-3 text-[13px] leading-relaxed text-amber">
          No se pudieron leer las estadísticas: {error?.message ?? "sin datos"}. Si es la primera
          vez, falta correr <code>supabase/migrations/0002_analytics.sql</code> en la base.
        </p>
      ) : (
        <Panel datos={data as unknown as Resumen} />
      )}
    </main>
  );
}
