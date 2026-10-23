import { nombreSitio } from "./sitios";

/** Forma de lo que devuelve `public.analytics_resumen()`. */
export interface Resumen {
  dias: number;
  /** Dominio filtrado, o null si se está viendo todo. Falta antes de la migración 0004. */
  sitio?: string | null;
  /** Sesiones por dominio en todo el período, sin importar el filtro. `k` vacío = sin dato. */
  sitios?: Item[];
  kpis: {
    visitas: number;
    sesiones: number;
    visitantes: number;
    acciones: number;
    tiempo_activo_s: number;
    paginas_por_sesion: number;
    rebote_pct: number;
  };
  por_dia: { dia: string; visitas: number; visitantes: number }[];
  dispositivos: Item[];
  paises: Item[];
  ciudades: (Item & { pais: string | null })[];
  entradas: Item[];
  origenes: Item[];
  paginas: (Item & { u: number })[];
  acciones: (Item & { s: number })[];
  contenidos: Item[];
  embudo: Item[];
}

interface Item {
  k: string;
  n: number;
}

const numero = (n: number) => n.toLocaleString("es-AR");

function duracion(segundos: number): string {
  if (segundos < 60) return `${segundos} s`;
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${m} min ${String(s).padStart(2, "0")} s`;
}

const DISPOSITIVOS: Record<string, string> = {
  mobile: "Celular",
  tablet: "Tablet",
  desktop: "Computadora",
};

const ACCIONES: Record<string, string> = {
  video_play: "Reproducciones de video",
  share: "Veces que compartieron",
  map_point_open: "Puntos del mapa abiertos",
  gallery_open: "Galerías de fotos abiertas",
  intro_skip: "Intro omitida",
};

function nombrePais(codigo: string): string {
  try {
    return new Intl.DisplayNames(["es-AR"], { type: "region" }).of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}

export default function Panel({ datos }: { datos: Resumen }) {
  const { kpis } = datos;

  if (kpis.visitas === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
        <p className="text-[15px] font-medium text-ink">Todavía no hay visitas en este período</p>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-ink-soft">
          Las visitas aparecen apenas alguien entra al sitio público. Si ya hay tráfico y no se ve
          nada, revisá que el deploy tenga las variables de Supabase y que el visitante no tenga
          activado &quot;No rastrear&quot; en su navegador.
        </p>
      </div>
    );
  }

  const totalSesiones = kpis.sesiones || 1;

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi etiqueta="Visitas" valor={numero(kpis.visitas)} detalle="páginas vistas" />
        <Kpi etiqueta="Visitantes" valor={numero(kpis.visitantes)} detalle="personas distintas" />
        <Kpi etiqueta="Sesiones" valor={numero(kpis.sesiones)} detalle="ingresos al sitio" />
        <Kpi
          etiqueta="Tiempo activo"
          valor={duracion(kpis.tiempo_activo_s)}
          detalle="promedio por sesión"
        />
        <Kpi
          etiqueta="Páginas por sesión"
          valor={String(kpis.paginas_por_sesion).replace(".", ",")}
          detalle="cuánto recorren"
        />
        <Kpi
          etiqueta="Rebote"
          valor={`${kpis.rebote_pct}%`}
          detalle="entran, no hacen nada y se van"
        />
        <Kpi etiqueta="Interacciones" valor={numero(kpis.acciones)} detalle="plays, compartidos, clics" />
        <Kpi
          etiqueta="Acciones por sesión"
          valor={(kpis.acciones / totalSesiones).toFixed(1).replace(".", ",")}
          detalle="qué tan activos son"
        />
      </section>

      <Tarjeta titulo="Visitas por día" descripcion="Páginas vistas y personas distintas, en hora de Buenos Aires.">
        <Grafico puntos={datos.por_dia} />
      </Tarjeta>

      <section className="grid gap-5 lg:grid-cols-2">
        {!datos.sitio && (datos.sitios?.length ?? 0) > 0 && (
          <Tarjeta titulo="Sitios" descripcion="En qué sitio ocurrieron las sesiones.">
            <Lista
              vacio="Sin datos."
              total={datos.sitios!.reduce((a, s) => a + s.n, 0)}
              items={datos.sitios!.map((s) => ({
                k: nombreSitio(s.k),
                n: s.n,
                nota: s.k && nombreSitio(s.k) !== s.k ? s.k : undefined,
                tenue: !s.k,
              }))}
            />
          </Tarjeta>
        )}

        <Tarjeta titulo="Qué hacen dentro del sitio" descripcion="De cada 100 sesiones, cuántas llegan a cada paso.">
          <ul className="space-y-3">
            {datos.embudo.map((paso, i) => {
              const pct = Math.round((100 * paso.n) / totalSesiones);
              return (
                <li key={paso.k}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="text-ink">
                      <span className="label-tech mr-2 text-[9px] text-ink-faint">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {paso.k}
                    </span>
                    <span className="text-ink-soft">
                      {numero(paso.n)} <span className="text-ink-faint">· {pct}%</span>
                    </span>
                  </div>
                  <Barra pct={pct} />
                </li>
              );
            })}
          </ul>
        </Tarjeta>

        <Tarjeta titulo="Acciones" descripcion="Lo que hacen una vez adentro.">
          <Lista
            vacio="Todavía no hay acciones registradas."
            items={datos.acciones.map((a) => ({
              k: ACCIONES[a.k] ?? a.k,
              n: a.n,
              nota: `${numero(a.s)} ${a.s === 1 ? "sesión" : "sesiones"}`,
            }))}
          />
        </Tarjeta>

        <Tarjeta titulo="Dispositivos" descripcion="Desde qué equipo entran.">
          <Lista
            vacio="Sin datos de dispositivo."
            etiquetaResto="Sin dato"
            total={totalSesiones}
            items={datos.dispositivos.map((d) => ({ k: DISPOSITIVOS[d.k] ?? d.k, n: d.n }))}
          />
        </Tarjeta>

        <Tarjeta titulo="Origen del tráfico" descripcion="De qué sitio vienen.">
          <Lista
            vacio="Sin datos de origen."
            etiquetaResto="Otros"
            total={totalSesiones}
            items={datos.origenes}
          />
        </Tarjeta>

        <Tarjeta titulo="Países" descripcion="Según la ubicación que informa el servidor.">
          <Lista
            vacio="Sin datos de ubicación: solo los deploys en Vercel informan el país."
            etiquetaResto="Sin ubicación"
            total={totalSesiones}
            items={datos.paises.map((p) => ({ k: nombrePais(p.k), n: p.n }))}
          />
        </Tarjeta>

        <Tarjeta titulo="Ciudades" descripcion="Las diez con más sesiones.">
          <Lista
            vacio="Sin datos de ubicación: solo los deploys en Vercel informan la ciudad."
            etiquetaResto="Otras / sin ubicación"
            total={totalSesiones}
            items={datos.ciudades.map((c) => ({
              k: c.k,
              n: c.n,
              nota: c.pais ? nombrePais(c.pais) : undefined,
            }))}
          />
        </Tarjeta>

        <Tarjeta titulo="Páginas más vistas" descripcion="Y cuántas personas distintas las vieron.">
          <Lista
            vacio="Sin datos."
            items={datos.paginas.map((p) => ({
              k: p.k,
              n: p.n,
              nota: `${numero(p.u)} persona${p.u === 1 ? "" : "s"}`,
            }))}
          />
        </Tarjeta>

        <Tarjeta titulo="Por dónde entran" descripcion="La primera página de cada sesión.">
          <Lista vacio="Sin datos." etiquetaResto="Otras" total={totalSesiones} items={datos.entradas} />
        </Tarjeta>

        {datos.contenidos.length > 0 && (
          <Tarjeta titulo="Videos más reproducidos" descripcion="Por contenido.">
            <Lista vacio="Sin datos." items={datos.contenidos} />
          </Tarjeta>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Kpi({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle: string }) {
  return (
    <div className="panel p-4">
      <p className="label-tech text-ink-faint">{etiqueta}</p>
      <p className="mt-2 text-2xl leading-none font-bold tracking-tight text-cyan">{valor}</p>
      <p className="mt-2 text-[11.5px] leading-snug text-ink-faint">{detalle}</p>
    </div>
  );
}

function Tarjeta({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-5">
      <header className="mb-4">
        <h2 className="text-[15px] font-bold tracking-tight text-ink">{titulo}</h2>
        {descripcion && <p className="mt-1 text-[12.5px] text-ink-faint">{descripcion}</p>}
      </header>
      {children}
    </section>
  );
}

function Barra({ pct, tenue = false }: { pct: number; tenue?: boolean }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-line" role="presentation">
      <div
        className={`h-full rounded-full ${tenue ? "bg-ink-faint/50" : "bg-cyan/70"}`}
        style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
      />
    </div>
  );
}

interface Fila {
  k: string;
  n: number;
  nota?: string;
  tenue?: boolean;
}

/**
 * Ranking con barra proporcional: al total si se pasa, si no al mayor.
 *
 * Con `total` y `etiquetaResto`, lo que no está en la lista (sesiones sin ese
 * dato, o fuera del top) se muestra como una última fila: así los porcentajes
 * siempre suman 100% y se ve cuánto falta explicar.
 */
function Lista({
  items,
  total,
  vacio,
  etiquetaResto,
}: {
  items: Fila[];
  total?: number;
  vacio: string;
  etiquetaResto?: string;
}) {
  if (items.length === 0) return <p className="text-[12.5px] text-ink-faint">{vacio}</p>;

  const restante = total !== undefined && etiquetaResto ? total - items.reduce((a, i) => a + i.n, 0) : 0;
  const filas: Fila[] =
    restante > 0 ? [...items, { k: etiquetaResto as string, n: restante, tenue: true }] : items;
  const base = total ?? Math.max(...items.map((i) => i.n), 1);

  return (
    <ul className="space-y-3">
      {filas.map((item) => {
        const pct = Math.round((100 * item.n) / base);
        return (
          <li key={item.k}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
              <span className={`min-w-0 truncate ${item.tenue ? "text-ink-faint" : "text-ink"}`} title={item.k}>
                {item.k}
                {item.nota && <span className="ml-2 text-[11.5px] text-ink-faint">{item.nota}</span>}
              </span>
              <span className="shrink-0 text-ink-soft">
                {numero(item.n)}
                {total !== undefined && <span className="text-ink-faint"> · {pct}%</span>}
              </span>
            </div>
            <Barra pct={pct} tenue={item.tenue} />
          </li>
        );
      })}
    </ul>
  );
}

/** Líneas de visitas y visitantes por día, en SVG plano: sin librería de gráficos. */
function Grafico({ puntos }: { puntos: Resumen["por_dia"] }) {
  const W = 800;
  const H = 220;
  const margen = { izq: 36, der: 12, sup: 12, inf: 26 };
  const ancho = W - margen.izq - margen.der;
  const alto = H - margen.sup - margen.inf;

  const maximo = Math.max(...puntos.map((p) => p.visitas), 1);
  // Un tope "redondo" para que los ejes digan 4, 8, 12 y no 3, 7, 11.
  const tope = Math.max(4, Math.ceil(maximo / 4) * 4);

  const x = (i: number) => margen.izq + (puntos.length === 1 ? ancho / 2 : (i / (puntos.length - 1)) * ancho);
  const y = (v: number) => margen.sup + alto - (v / tope) * alto;
  const linea = (campo: "visitas" | "visitantes") =>
    puntos.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p[campo]).toFixed(1)}`).join(" ");

  const area = `${linea("visitas")} L${x(puntos.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;
  const etiquetaDia = (dia: string) => {
    const [, m, d] = dia.split("-");
    return `${d}/${m}`;
  };
  const marcasX = [0, Math.floor((puntos.length - 1) / 2), puntos.length - 1].filter(
    (v, i, todos) => todos.indexOf(v) === i,
  );
  const conPuntos = puntos.length <= 31;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Visitas por día">
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (tope / 4) * i;
          return (
            <g key={i}>
              <line
                x1={margen.izq}
                x2={W - margen.der}
                y1={y(v)}
                y2={y(v)}
                stroke="currentColor"
                className="text-line"
                strokeWidth="1"
              />
              <text x={margen.izq - 8} y={y(v) + 3} textAnchor="end" className="fill-ink-faint" fontSize="10">
                {v}
              </text>
            </g>
          );
        })}

        <path d={area} className="fill-cyan/10" />
        <path d={linea("visitas")} fill="none" className="stroke-cyan" strokeWidth="2" strokeLinejoin="round" />
        <path
          d={linea("visitantes")}
          fill="none"
          className="stroke-mint"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          strokeLinejoin="round"
        />

        {conPuntos &&
          puntos.map((p, i) => (
            <circle key={p.dia} cx={x(i)} cy={y(p.visitas)} r="3.5" className="fill-cyan">
              <title>{`${etiquetaDia(p.dia)}: ${p.visitas} visitas, ${p.visitantes} visitantes`}</title>
            </circle>
          ))}

        {marcasX.map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 6}
            textAnchor={i === 0 ? "start" : i === puntos.length - 1 ? "end" : "middle"}
            className="fill-ink-faint"
            fontSize="10"
          >
            {etiquetaDia(puntos[i].dia)}
          </text>
        ))}
      </svg>

      <div className="mt-2 flex items-center gap-5 text-[11.5px] text-ink-faint">
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-5 bg-cyan" /> Visitas
        </span>
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-5 border-t-2 border-dashed border-mint" /> Visitantes
        </span>
      </div>
    </div>
  );
}
