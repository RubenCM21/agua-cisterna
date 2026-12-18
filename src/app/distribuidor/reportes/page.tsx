"use client";
import { useCallback, useEffect, useState } from "react";
import { Ban, CircleAlert, CircleCheck, Droplets, FileDown, Hourglass, PackageCheck, Receipt, Sparkles, Table2, TriangleAlert, type LucideIcon } from "lucide-react";
import { Aviso, Boton, Cargando, Chip, Contenido, Encabezado, Insignia, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { GraficoBarras } from "@/components/GraficoBarras";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { CILINDRO, ESTADOS, fecha, hora, hoyLima, litros, soles } from "@/lib/formato";
import { pdfReporte } from "@/lib/pdf";
import type { Estado, EstadoCilindro, Reporte } from "@/lib/tipos";

const FILTROS: (Estado | "todos")[] = ["todos", "por_validar", "confirmado", "programado", "entregado", "rechazado", "cancelado"];

const PERIODOS = [
  { id: "hoy", texto: "Hoy", rango: () => [hoyLima(), hoyLima()] },
  { id: "7", texto: "7 días", rango: () => [hoyLima(-6), hoyLima()] },
  { id: "mes", texto: "Este mes", rango: () => [hoyLima().slice(0, 8) + "01", hoyLima()] },
] as const;

const HIGIENE: { k: EstadoCilindro; color: string; I: LucideIcon; ico: string }[] = [
  { k: "limpio", color: "bg-emerald-500", I: CircleCheck, ico: "text-emerald-600" },
  { k: "aceptable", color: "bg-amber-400", I: CircleAlert, ico: "text-amber-600" },
  { k: "sucio", color: "bg-red-500", I: TriangleAlert, ico: "text-red-600" },
];

export default function Reportes() {
  const sesion = useSesion("distribuidor");
  const [desde, setDesde] = useState(hoyLima(-6));
  const [hasta, setHasta] = useState(hoyLima());
  const [r, setR] = useState<Reporte | null>(null);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState<Estado | "todos">("todos");

  const cargar = useCallback(async () => {
    if (!sesion) return;
    if (desde > hasta) return setError("La fecha inicial debe ser anterior a la final.");
    setError("");
    setR(null);
    try { setR(await rpc<Reporte>("reporte", { p_token: sesion.token, p_desde: desde, p_hasta: hasta })); }
    catch (e) { setError((e as Error).message); }
  }, [sesion, desde, hasta]);

  useEffect(() => { cargar(); }, [cargar]); // eslint-disable-line react-hooks/set-state-in-effect

  const detalle = r ? r.detalle.filter((d) => filtro === "todos" || d.estado === filtro) : [];
  const higieneTotal = r ? HIGIENE.reduce((s, h) => s + (r.higiene[h.k] ?? 0), 0) : 0;

  return (
    <>
      <Encabezado titulo="Reportes" subtitulo="Litros, facturación e higiene">
        <div className="flex gap-2">
          {PERIODOS.map((p) => {
            const [d, h] = p.rango();
            const activo = d === desde && h === hasta;
            return (
              <button key={p.id} onClick={() => { setDesde(d); setHasta(h); }} aria-pressed={activo}
                className={`min-h-11 flex-1 rounded-full text-sm font-bold transition ${activo ? "bg-white text-oceano-800" : "bg-white/15 ring-1 ring-white/25"}`}>{p.texto}</button>
            );
          })}
        </div>
      </Encabezado>
      <Contenido conNav>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1"><span className="px-1 text-xs font-bold text-slate-500">Desde</span>
            <input type="date" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-3 font-semibold" /></label>
          <label className="space-y-1"><span className="px-1 text-xs font-bold text-slate-500">Hasta</span>
            <input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-3 font-semibold" /></label>
        </div>

        {error && <Aviso>{error}</Aviso>}
        {!r && !error && <Cargando texto="Calculando reporte…" />}
        {r && (
          <>
            <section className="relative animate-aparecer overflow-hidden rounded-3xl bg-gradient-to-br from-oceano-900 via-oceano-700 to-cyan-600 p-5 text-white shadow-flotante">
              <span aria-hidden className="absolute -right-10 -top-12 size-40 rounded-full bg-white/10" />
              <p className="relative text-sm font-bold text-oceano-100">Monto facturado (pedidos entregados)</p>
              <p className="cifras relative mt-1 text-[40px] font-extrabold leading-none tracking-tight">{soles(r.facturado_total)}</p>
              <div className="relative mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                  <p className="flex items-center gap-1.5 text-oceano-100"><Droplets aria-hidden className="size-4" /> Agua</p>
                  <p className="cifras text-lg font-extrabold">{soles(r.facturado_agua)}</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                  <p className="flex items-center gap-1.5 text-oceano-100"><Sparkles aria-hidden className="size-4" /> Limpieza</p>
                  <p className="cifras text-lg font-extrabold">{soles(r.facturado_limpieza)}</p>
                </div>
              </div>
              <p className="relative mt-3 text-sm text-oceano-100">Cobrado por adelantado y pendiente de entrega: <b className="cifras text-white">{soles(r.cobrado_por_entregar)}</b></p>
            </section>

            <div className="grid grid-cols-2 gap-2">
              <Kpi I={Droplets} v={litros(r.litros_entregados)} k="Litros entregados" />
              <Kpi I={Hourglass} v={litros(r.litros_pendientes)} k="Litros aceptados por entregar" />
              <Kpi I={PackageCheck} v={`${r.entregados} / ${r.pedidos_total}`} k="Pedidos entregados / registrados" />
              <Kpi I={Sparkles} v={String(r.limpiezas)} k="Servicios de limpieza" />
              <Kpi I={Receipt} v={soles(r.ticket_promedio)} k="Ticket promedio" />
              <Kpi I={Ban} v={`${r.tasa_rechazo}%`} k="Pedidos rechazados" />
            </div>

            <Tarjeta>
              <p className="text-base font-extrabold">Litros entregados por día</p>
              {r.por_dia.length === 0 ? <p className="mt-2 text-sm text-slate-500">Sin entregas en el periodo.</p> : (
                <>
                  <div className="mt-3"><GraficoBarras datos={r.por_dia} /></div>
                  <details className="group mt-2">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full px-2 py-1 text-sm font-bold text-oceano-700 hover:bg-oceano-50">
                      <Table2 aria-hidden className="size-4" /> Ver como tabla
                    </summary>
                    <table className="mt-2 w-full text-sm">
                      <thead><tr className="text-left text-xs text-slate-500"><th className="py-1 font-semibold">Día</th><th className="text-right font-semibold">Pedidos</th><th className="text-right font-semibold">Litros</th><th className="text-right font-semibold">Total</th></tr></thead>
                      <tbody className="cifras">{r.por_dia.map((d) => (
                        <tr key={d.dia} className="border-t border-slate-100"><td className="py-2 capitalize">{fecha(d.dia)}</td><td className="text-right">{d.pedidos}</td><td className="text-right">{litros(d.litros)}</td><td className="text-right font-bold">{soles(d.total)}</td></tr>
                      ))}</tbody>
                    </table>
                  </details>
                </>
              )}
            </Tarjeta>

            <Tarjeta className="space-y-3">
              <p className="text-base font-extrabold">Higiene de cilindros al entregar</p>
              {higieneTotal === 0 ? <p className="text-sm text-slate-500">Sin entregas registradas en el periodo.</p> : (
                <>
                  <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                    {HIGIENE.map((h) => (r.higiene[h.k] ?? 0) > 0 && (
                      <span key={h.k} className={`${h.color} first:rounded-l-full last:rounded-r-full`} style={{ width: `${((r.higiene[h.k] ?? 0) / higieneTotal) * 100}%` }} />
                    ))}
                  </div>
                  <ul className="space-y-1.5">
                    {HIGIENE.map(({ k, I, ico }) => {
                      const n = r.higiene[k] ?? 0;
                      return (
                        <li key={k} className="flex items-center gap-2 text-sm">
                          <I aria-hidden className={`size-4 ${ico}`} />
                          <span className="flex-1 font-semibold text-slate-700">{CILINDRO[k].texto}</span>
                          <span className="cifras font-bold">{n} <span className="font-medium text-slate-400">({Math.round((n / higieneTotal) * 100)}%)</span></span>
                        </li>
                      );
                    })}
                  </ul>
                  {(r.higiene.sucio ?? 0) > 0 && (
                    <p className="flex items-start gap-2 rounded-2xl bg-red-50 p-3 text-sm text-red-900"><Sparkles aria-hidden className="mt-0.5 size-4 shrink-0" /> Ofrece el servicio de limpieza a las familias con cilindros sucios.</p>
                  )}
                </>
              )}
            </Tarjeta>

            <Titulo>Detalle de pedidos ({detalle.length})</Titulo>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Filtrar por estado">
              {FILTROS.map((f) => {
                const n = f === "todos" ? r.detalle.length : (r.por_estado[f] ?? 0);
                return <Chip key={f} activo={filtro === f} onClick={() => setFiltro(f)}>{f === "todos" ? "Todos" : ESTADOS[f].texto} ({n})</Chip>;
              })}
            </div>
            <Boton onClick={() => pdfReporte(r, detalle, filtro === "todos" ? "Todos" : ESTADOS[filtro].texto)}>
              <FileDown aria-hidden className="size-5" /> Descargar reporte en PDF
            </Boton>
            {detalle.length === 0 ? <Vacio titulo="Sin pedidos con este filtro" /> : (
              <ul className="space-y-2">
                {detalle.map((d) => (
                  <li key={d.id} className="flex animate-aparecer items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/[0.04]">
                    <div className="min-w-0">
                      <p className="truncate font-extrabold">#{d.id} {d.poblador}</p>
                      <p className="cifras text-sm text-slate-500">{fecha(d.fecha)} · {litros(d.litros)}{d.limpieza ? " + limp." : ""} · {soles(d.total)}</p>
                      {d.fecha_programada && <p className="text-xs text-slate-400">Atención: {fecha(d.fecha_programada)} {hora(d.hora_programada)}</p>}
                    </div>
                    <Insignia estado={d.estado} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Contenido>
    </>
  );
}

function Kpi({ v, k, I }: { v: string; k: string; I: LucideIcon }) {
  return (
    <div className="flex animate-aparecer items-start gap-2.5 rounded-3xl bg-white p-3.5 shadow-tarjeta ring-1 ring-slate-900/[0.04]">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-oceano-50 text-oceano-600"><I aria-hidden className="size-[18px]" /></span>
      <div className="min-w-0">
        <p className="cifras text-lg font-extrabold leading-tight text-slate-900">{v}</p>
        <p className="text-[11px] font-semibold leading-snug text-slate-500">{k}</p>
      </div>
    </div>
  );
}
