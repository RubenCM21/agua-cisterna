"use client";
import { useCallback, useEffect, useState } from "react";
import { Aviso, Boton, Cargando, Contenido, Encabezado, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { CILINDRO, ESTADOS, fecha, hora, hoyLima, litros, soles } from "@/lib/formato";
import { pdfReporte } from "@/lib/pdf";
import type { Estado, Reporte } from "@/lib/tipos";

const FILTROS: (Estado | "todos")[] = ["todos", "por_validar", "confirmado", "programado", "entregado", "rechazado", "cancelado"];

const PERIODOS = [
  { id: "hoy", texto: "Hoy", rango: () => [hoyLima(), hoyLima()] },
  { id: "7", texto: "7 días", rango: () => [hoyLima(-6), hoyLima()] },
  { id: "mes", texto: "Este mes", rango: () => [hoyLima().slice(0, 8) + "01", hoyLima()] },
] as const;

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
  const higieneTotal = r ? (r.higiene.limpio ?? 0) + (r.higiene.aceptable ?? 0) + (r.higiene.sucio ?? 0) : 0;

  return (
    <>
      <Encabezado titulo="Reportes" subtitulo="Volumen, facturación e higiene" />
      <Contenido conNav>
        <div className="grid grid-cols-3 gap-2">
          {PERIODOS.map((p) => {
            const [d, h] = p.rango();
            const activo = d === desde && h === hasta;
            return (
              <button key={p.id} onClick={() => { setDesde(d); setHasta(h); }}
                className={`min-h-12 rounded-xl font-semibold ${activo ? "bg-sky-700 text-white" : "bg-white ring-1 ring-slate-300"}`}>{p.texto}</button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1"><span className="text-sm font-medium">Desde</span>
            <input type="date" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} className="min-h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-2" /></label>
          <label className="space-y-1"><span className="text-sm font-medium">Hasta</span>
            <input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} className="min-h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-2" /></label>
        </div>

        {error && <Aviso>{error}</Aviso>}
        {!r && !error && <Cargando texto="Calculando reporte…" />}
        {r && (
          <>
            <Tarjeta className="bg-sky-700 text-white ring-0">
              <p className="text-sky-100">Monto facturado (pedidos entregados)</p>
              <p className="text-4xl font-extrabold">{soles(r.facturado_total)}</p>
              <p className="text-sm text-sky-100">Agua {soles(r.facturado_agua)} · Limpieza {soles(r.facturado_limpieza)}</p>
              <p className="mt-2 text-sm text-sky-100">Cobrado por adelantado y pendiente de entrega: <b className="text-white">{soles(r.cobrado_por_entregar)}</b></p>
            </Tarjeta>

            <div className="grid grid-cols-2 gap-2">
              <Kpi v={litros(r.litros_entregados)} k="Litros entregados" />
              <Kpi v={litros(r.litros_pendientes)} k="Litros aceptados por entregar" />
              <Kpi v={`${r.entregados} / ${r.pedidos_total}`} k="Pedidos entregados / registrados" />
              <Kpi v={String(r.limpiezas)} k="Servicios de limpieza" />
              <Kpi v={soles(r.ticket_promedio)} k="Ticket promedio" />
              <Kpi v={`${r.tasa_rechazo}%`} k="Pedidos rechazados" />
            </div>

            <Tarjeta className="space-y-3">
              <h2 className="font-bold">Higiene de cilindros al entregar</h2>
              {higieneTotal === 0 ? <p className="text-slate-600">Sin entregas registradas en el periodo.</p> :
                (["limpio", "aceptable", "sucio"] as const).map((k) => {
                  const n = r.higiene[k] ?? 0;
                  const pct = Math.round((n / higieneTotal) * 100);
                  return (
                    <div key={k}>
                      <div className="flex justify-between text-sm"><span>{CILINDRO[k].texto}</span><span className="font-semibold">{n} ({pct}%)</span></div>
                      <div className="h-3 rounded-full bg-slate-100">
                        <div className={`h-3 rounded-full ${k === "limpio" ? "bg-emerald-500" : k === "aceptable" ? "bg-amber-400" : "bg-red-500"}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              {(r.higiene.sucio ?? 0) > 0 && <p className="text-sm text-red-800">💡 Ofrece el servicio de limpieza a las familias con cilindros sucios.</p>}
            </Tarjeta>

            <Tarjeta>
              <h2 className="mb-2 font-bold">Entregas por día</h2>
              {r.por_dia.length === 0 ? <p className="text-slate-600">Sin entregas en el periodo.</p> : (
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-slate-600"><th className="py-1">Día</th><th className="text-right">Pedidos</th><th className="text-right">Litros</th><th className="text-right">Total</th></tr></thead>
                  <tbody>{r.por_dia.map((d) => (
                    <tr key={d.dia} className="border-t border-slate-100"><td className="py-2 capitalize">{fecha(d.dia)}</td><td className="text-right">{d.pedidos}</td><td className="text-right">{litros(d.litros)}</td><td className="text-right font-semibold">{soles(d.total)}</td></tr>
                  ))}</tbody>
                </table>
              )}
            </Tarjeta>

            <h2 className="pt-2 font-bold">Detalle de pedidos ({detalle.length})</h2>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrar por estado">
              {FILTROS.map((f) => {
                const n = f === "todos" ? r.detalle.length : (r.por_estado[f] ?? 0);
                return (
                  <button key={f} onClick={() => setFiltro(f)} aria-pressed={filtro === f}
                    className={`min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold ring-1 ${filtro === f ? "bg-sky-700 text-white ring-sky-700" : "bg-white ring-slate-300"}`}>
                    {f === "todos" ? "Todos" : ESTADOS[f].texto} ({n})
                  </button>
                );
              })}
            </div>
            <Boton onClick={() => pdfReporte(r, detalle, filtro === "todos" ? "Todos" : ESTADOS[filtro].texto)}>📄 Descargar reporte en PDF</Boton>
            {detalle.length === 0 ? <Vacio titulo="Sin pedidos con este filtro" /> : (
              <ul className="space-y-2">
                {detalle.map((d) => (
                  <li key={d.id}>
                    <Tarjeta className="flex items-center justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">#{d.id} {d.poblador}</p>
                        <p className="text-sm text-slate-600">{fecha(d.fecha)} · {litros(d.litros)}{d.limpieza ? " + limp." : ""} · {soles(d.total)}</p>
                        {d.fecha_programada && <p className="text-sm text-slate-500">Atención: {fecha(d.fecha_programada)} {hora(d.hora_programada)}</p>}
                      </div>
                      <Insignia estado={d.estado} />
                    </Tarjeta>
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

function Kpi({ v, k }: { v: string; k: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
      <p className="text-2xl font-extrabold text-slate-900">{v}</p>
      <p className="text-sm text-slate-600">{k}</p>
    </div>
  );
}
