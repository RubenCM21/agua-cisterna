"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Aviso, Boton, Cargando, Contenido, Encabezado, Tarjeta, Vacio } from "@/components/ui";
import { Mapa, type Marca } from "@/components/Mapa";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { CILINDRO, fecha, hora, hoyLima, litros } from "@/lib/formato";
import { enlaceGoogleMaps, largoRuta, optimizarPorHorario } from "@/lib/ruta";
import { pdfHojaRuta } from "@/lib/pdf";
import type { Config, EstadoCilindro, Pedido } from "@/lib/tipos";

export default function Ruta() {
  const sesion = useSesion("distribuidor");
  const [config, setConfig] = useState<Config | null>(null);
  const [todos, setTodos] = useState<Pedido[] | null>(null);
  const [dia, setDia] = useState(hoyLima());
  const [orden, setOrden] = useState<number[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "error" | "exito" | "info"; texto: string } | null>(null);
  const [entregando, setEntregando] = useState<Pedido | null>(null);

  const cargar = useCallback(async () => {
    if (!sesion) return;
    try {
      const [c, p] = await Promise.all([
        rpc<Config>("obtener_config"),
        rpc<Pedido[]>("listar_pedidos", { p_token: sesion.token, p_estados: ["confirmado", "programado", "entregado"] }),
      ]);
      setConfig(c);
      setTodos(p);
    } catch (e) { setMsg({ tipo: "error", texto: (e as Error).message }); }
  }, [sesion]);

  useEffect(() => { cargar(); }, [cargar]); // eslint-disable-line react-hooks/set-state-in-effect

  // Pendientes del día: pedidos aceptados con atención en esa fecha (con o sin ruta guardada)
  const pendientes = useMemo(
    () => (todos ?? []).filter((p) => (p.estado === "confirmado" || p.estado === "programado") && p.fecha_programada === dia),
    [todos, dia],
  );
  const entregadosDia = useMemo(
    () => (todos ?? []).filter((p) => p.estado === "entregado" && p.fecha_programada === dia),
    [todos, dia],
  );
  const base = config ? { lat: config.base_lat, lng: config.base_lng } : null;

  // Orden inicial: si todo ya está programado se respeta el orden guardado; si hay nuevos, se optimiza.
  useEffect(() => {
    if (!base) return;
    const hayNuevos = pendientes.some((p) => p.estado === "confirmado");
    const ids = hayNuevos
      ? optimizarPorHorario(base, pendientes).map((p) => p.id)
      : [...pendientes].sort((a, b) => (a.orden_ruta ?? 0) - (b.orden_ruta ?? 0)).map((p) => p.id);
    setOrden(ids); // eslint-disable-line react-hooks/set-state-in-effect
  }, [pendientes, base?.lat, base?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!sesion || !todos || !config || !base) return (<><Encabezado titulo="Ruta de entrega" /><Contenido>{msg ? <Aviso>{msg.texto}</Aviso> : <Cargando />}</Contenido></>);

  const paradas = orden.map((id) => pendientes.find((p) => p.id === id)).filter(Boolean) as Pedido[];
  const km = largoRuta(base, paradas);
  const sinGuardar = paradas.some((p, i) => p.estado !== "programado" || p.orden_ruta !== i + 1);
  const totalL = paradas.reduce((s, p) => s + p.litros, 0);

  const marcas: Marca[] = [
    { ...base, etiqueta: "🚚", color: "#0f172a", popup: config.base_nombre },
    ...paradas.map((p, i) => ({ lat: p.lat, lng: p.lng, etiqueta: String(i + 1), color: p.estado === "programado" ? "#4338ca" : "#0369a1", popup: `${i + 1}. ${hora(p.hora_programada)} · ${p.poblador} · ${litros(p.litros)}` })),
  ];

  const reoptimizar = () => {
    const antes = km;
    const nuevo = optimizarPorHorario(base, paradas);
    setOrden(nuevo.map((p) => p.id));
    const despues = largoRuta(base, nuevo);
    setMsg({ tipo: "info", texto: despues < antes - 0.01 ? `Ruta optimizada: ${antes.toFixed(1)} → ${despues.toFixed(1)} km.` : "La ruta ya es la más corta respetando los horarios." });
  };

  const mover = (i: number, d: -1 | 1) => {
    const n = [...orden];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    setOrden(n);
  };

  const guardar = async () => {
    setGuardando(true); setMsg(null);
    try {
      await rpc("programar_ruta", { p_token: sesion.token, p_fecha: dia, p_ids: orden });
      setMsg({ tipo: "exito", texto: `Ruta guardada. ${paradas.length} familias ya ven su fecha de entrega y número de parada.` });
      await cargar();
    } catch (e) { setMsg({ tipo: "error", texto: (e as Error).message }); }
    setGuardando(false);
  };

  const confirmarEntrega = async (estado: EstadoCilindro, obs: string) => {
    if (!entregando) return;
    try {
      await rpc("marcar_entregado", { p_token: sesion.token, p_id: entregando.id, p_estado_cilindro: estado, p_observacion: obs });
      setMsg({ tipo: "exito", texto: `Entrega a ${entregando.poblador} registrada.` });
      setEntregando(null);
      await cargar();
    } catch (e) { setMsg({ tipo: "error", texto: (e as Error).message }); }
  };

  return (
    <>
      <Encabezado titulo="Ruta de entrega" subtitulo={`Salida: ${config.base_nombre}`} />
      <Contenido conNav>
        <div className="flex items-end gap-2">
          <label className="flex-1 space-y-1">
            <span className="block font-medium">Día de entrega</span>
            <input type="date" value={dia} min={hoyLima(-7)} onChange={(e) => setDia(e.target.value)}
              className="min-h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-lg" />
          </label>
          <button onClick={() => setDia(hoyLima())} className="min-h-12 rounded-xl bg-white px-3 font-semibold ring-1 ring-slate-300">Hoy</button>
          <button onClick={() => setDia(hoyLima(1))} className="min-h-12 rounded-xl bg-white px-3 font-semibold ring-1 ring-slate-300">Mañana</button>
        </div>

        {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}

        {paradas.length === 0 ? (
          <Vacio titulo="No hay entregas pendientes para este día" texto="Acepta pedidos en la pestaña Pedidos asignándoles esta fecha y aparecerán aquí." />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Dato v={String(paradas.length)} k="paradas" />
              <Dato v={litros(totalL)} k="a entregar" />
              <Dato v={km.toFixed(1)} k="km aprox." />
            </div>
            <Mapa centro={[base.lat, base.lng]} marcas={marcas} linea={[[base.lat, base.lng], ...paradas.map((p) => [p.lat, p.lng] as [number, number])]} alto={300} />

            {sinGuardar ? (
              <Tarjeta className="space-y-2 bg-amber-50 ring-amber-200">
                <p className="font-semibold text-amber-950">Ruta sin guardar</p>
                <p className="text-sm text-amber-900">Ordenada por hora de atención y, dentro de cada hora, por cercanía desde la base. Revísala y guárdala para avisar a las familias su n.º de parada.</p>
                <Boton onClick={guardar} cargando={guardando}>✓ Guardar ruta del {fecha(dia)}</Boton>
              </Tarjeta>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <a href={enlaceGoogleMaps(base, paradas)} target="_blank" rel="noreferrer"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-sky-700 px-3 font-semibold text-white">🧭 Navegar</a>
                <Boton variante="secundario" onClick={() => pdfHojaRuta(dia, config.base_nombre, paradas, km)}>📄 Hoja de ruta</Boton>
              </div>
            )}
            <Boton variante="fantasma" onClick={reoptimizar}>↻ Volver a optimizar (hora + cercanía)</Boton>

            <ol className="space-y-2">
              {paradas.map((p, i) => (
                <li key={p.id}>
                  <Tarjeta className="flex gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-700 text-lg font-bold text-white">{i + 1}</span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-bold">{p.poblador}</p>
                      <p className="text-sm font-semibold text-sky-800">🕒 {hora(p.hora_programada)} · {litros(p.litros)}{p.limpieza ? " · 🧽 limpieza" : ""}</p>
                      <p className="text-sm text-slate-700">{p.direccion}</p>
                      {p.referencia && <p className="text-sm text-slate-500">{p.referencia}</p>}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <a href={`tel:${p.telefono}`} className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-sky-800 ring-1 ring-sky-300">📞 Llamar</a>
                        {p.estado === "programado" && !sinGuardar && (
                          <button onClick={() => setEntregando(p)} className="min-h-10 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white">✓ Entregado</button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button aria-label={`Subir parada ${i + 1}`} disabled={i === 0} onClick={() => mover(i, -1)} className="size-10 rounded-lg ring-1 ring-slate-300 disabled:opacity-30">▲</button>
                      <button aria-label={`Bajar parada ${i + 1}`} disabled={i === paradas.length - 1} onClick={() => mover(i, 1)} className="size-10 rounded-lg ring-1 ring-slate-300 disabled:opacity-30">▼</button>
                    </div>
                  </Tarjeta>
                </li>
              ))}
            </ol>
          </>
        )}

        {entregadosDia.length > 0 && (
          <details className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <summary className="cursor-pointer font-semibold">✅ Entregados este día ({entregadosDia.length})</summary>
            <ul className="mt-2 divide-y divide-slate-100">
              {entregadosDia.map((p) => (
                <li key={p.id} className="flex justify-between py-2 text-sm">
                  <span>{p.poblador} · {litros(p.litros)}</span>
                  {p.estado_cilindro && <span className={`rounded px-2 ${CILINDRO[p.estado_cilindro].clase}`}>{CILINDRO[p.estado_cilindro].texto}</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </Contenido>

      {entregando && <HojaEntrega p={entregando} onCerrar={() => setEntregando(null)} onConfirmar={confirmarEntrega} />}
    </>
  );
}

function Dato({ v, k }: { v: string; k: string }) {
  return (
    <div className="rounded-xl bg-white p-2 ring-1 ring-slate-200">
      <p className="text-2xl font-extrabold text-sky-800">{v}</p>
      <p className="text-xs text-slate-600">{k}</p>
    </div>
  );
}

/** Registro rápido de la entrega con el estado de higiene del cilindro. */
function HojaEntrega({ p, onCerrar, onConfirmar }:
  { p: Pedido; onCerrar: () => void; onConfirmar: (e: EstadoCilindro, obs: string) => Promise<void> }) {
  const [estado, setEstado] = useState<EstadoCilindro | null>(null);
  const [obs, setObs] = useState("");
  const [cargando, setCargando] = useState(false);
  return (
    <div className="fixed inset-0 z-[2000] flex items-end bg-black/40" role="dialog" aria-modal="true" aria-labelledby="titulo-entrega" onClick={onCerrar}>
      <div className="mx-auto w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div>
          <h2 id="titulo-entrega" className="text-xl font-bold">Entrega a {p.poblador}</h2>
          <p className="text-slate-600">{litros(p.litros)}{p.limpieza ? " · con limpieza de cilindro" : ""}</p>
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-2 font-semibold">¿Cómo estaban los cilindros de almacenamiento?</legend>
          {(["limpio", "aceptable", "sucio"] as const).map((k) => (
            <label key={k} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-4 ring-2 ${estado === k ? "ring-sky-700 bg-sky-50" : "ring-slate-200"}`}>
              <input type="radio" name="hig" checked={estado === k} onChange={() => setEstado(k)} className="size-5 accent-sky-700" />
              <span className={`rounded px-2 py-0.5 font-semibold ${CILINDRO[k].clase}`}>{CILINDRO[k].texto}</span>
            </label>
          ))}
        </fieldset>
        <input aria-label="Observación" placeholder="Observación (opcional)" value={obs} onChange={(e) => setObs(e.target.value)}
          className="min-h-12 w-full rounded-xl border-2 border-slate-300 px-3" />
        <div className="grid grid-cols-2 gap-2">
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton variante="exito" disabled={!estado} cargando={cargando}
            onClick={async () => { setCargando(true); await onConfirmar(estado!, obs); setCargando(false); }}>Confirmar</Boton>
        </div>
      </div>
    </div>
  );
}
