"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown, ChevronUp, CircleCheck, Clock, Droplets, FileDown, MapPinned, Navigation, PackageCheck, Phone, RefreshCw,
  Route as IconoRuta, Sparkles, TriangleAlert, CircleAlert, type LucideIcon,
} from "lucide-react";
import { Aviso, Boton, Cargando, Contenido, Encabezado, Vacio } from "@/components/ui";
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

  const encabezado = (
    <Encabezado titulo="Ruta de entrega" subtitulo={config ? `Salida: ${config.base_nombre}` : ""}>
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Día de entrega</span>
          <input type="date" value={dia} min={hoyLima(-7)} onChange={(e) => setDia(e.target.value)}
            className="min-h-11 w-full rounded-full bg-white/15 px-4 text-sm font-bold text-white ring-1 ring-white/25 [color-scheme:dark]" />
        </label>
        <button onClick={() => setDia(hoyLima())} aria-pressed={dia === hoyLima()}
          className={`min-h-11 rounded-full px-4 text-sm font-bold transition ${dia === hoyLima() ? "bg-white text-oceano-800" : "bg-white/15 ring-1 ring-white/25"}`}>Hoy</button>
        <button onClick={() => setDia(hoyLima(1))} aria-pressed={dia === hoyLima(1)}
          className={`min-h-11 rounded-full px-4 text-sm font-bold transition ${dia === hoyLima(1) ? "bg-white text-oceano-800" : "bg-white/15 ring-1 ring-white/25"}`}>Mañana</button>
      </div>
    </Encabezado>
  );

  if (!sesion || !todos || !config || !base) return (<>{encabezado}<Contenido>{msg ? <Aviso>{msg.texto}</Aviso> : <Cargando />}</Contenido></>);

  const paradas = orden.map((id) => pendientes.find((p) => p.id === id)).filter(Boolean) as Pedido[];
  const km = largoRuta(base, paradas);
  const sinGuardar = paradas.some((p, i) => p.estado !== "programado" || p.orden_ruta !== i + 1);
  const totalL = paradas.reduce((s, p) => s + p.litros, 0);

  const marcas: Marca[] = [
    { ...base, tipo: "camion", popup: config.base_nombre },
    ...paradas.map((p, i) => ({ lat: p.lat, lng: p.lng, tipo: "parada" as const, etiqueta: String(i + 1), popup: `${i + 1}. ${hora(p.hora_programada)} · ${p.poblador} · ${litros(p.litros)}` })),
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
      {encabezado}
      <Contenido conNav>
        {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}

        {paradas.length === 0 ? (
          <Vacio icono={MapPinned} titulo="No hay entregas pendientes para este día" texto="Acepta pedidos en la pestaña Pedidos asignándoles esta fecha y aparecerán aquí." />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Dato icono={MapPinned} v={String(paradas.length)} k="paradas" />
              <Dato icono={Droplets} v={litros(totalL)} k="a entregar" />
              <Dato icono={IconoRuta} v={`${km.toFixed(1)}`} k="km aprox." />
            </div>
            <Mapa centro={[base.lat, base.lng]} marcas={marcas} linea={[[base.lat, base.lng], ...paradas.map((p) => [p.lat, p.lng] as [number, number])]} alto={290} />

            {sinGuardar ? (
              <section className="animate-aparecer space-y-3 rounded-3xl bg-gradient-to-br from-amber-50 to-orange-50 p-5 ring-1 ring-amber-200">
                <p className="flex items-center gap-2 font-extrabold text-amber-950"><TriangleAlert aria-hidden className="size-5 text-amber-600" /> Ruta sin guardar</p>
                <p className="text-sm text-amber-900">Ordenada por hora de atención y, dentro de cada hora, por cercanía desde la base. Revísala y guárdala para avisar a las familias su n.º de parada.</p>
                <Boton onClick={guardar} cargando={guardando}><CircleCheck aria-hidden className="size-5" /> Guardar ruta del {fecha(dia)}</Boton>
              </section>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <a href={enlaceGoogleMaps(base, paradas)} target="_blank" rel="noreferrer"
                  className="inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-oceano-600 to-oceano-800 px-3 font-bold text-white shadow-boton transition active:scale-[0.98]">
                  <Navigation aria-hidden className="size-5" /> Navegar
                </a>
                <Boton variante="secundario" onClick={() => pdfHojaRuta(dia, config.base_nombre, paradas, km)}><FileDown aria-hidden className="size-5" /> Hoja de ruta</Boton>
              </div>
            )}
            <Boton variante="fantasma" onClick={reoptimizar}><RefreshCw aria-hidden className="size-4" /> Volver a optimizar (hora + cercanía)</Boton>

            <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-0.5 before:rounded-full before:bg-gradient-to-b before:from-oceano-300 before:to-cyan-200">
              {paradas.map((p, i) => (
                <li key={p.id} className="relative flex animate-aparecer gap-3">
                  <span className="relative z-10 mt-4 grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-oceano-600 to-oceano-800 text-lg font-extrabold text-white shadow-boton ring-4 ring-fondo">{i + 1}</span>
                  <div className="min-w-0 flex-1 rounded-3xl bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/[0.04]">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="cifras inline-flex items-center gap-1 rounded-full bg-oceano-50 px-2.5 py-0.5 text-xs font-extrabold text-oceano-800">
                          <Clock aria-hidden className="size-3.5" /> {hora(p.hora_programada)}
                        </span>
                        <p className="mt-1.5 font-extrabold">{p.poblador}</p>
                        <p className="cifras flex items-center gap-1.5 text-sm font-bold text-oceano-700">
                          {litros(p.litros)}{p.limpieza && <><span className="text-slate-300">·</span><Sparkles aria-hidden className="size-3.5 text-cyan-600" /> limpieza</>}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button aria-label={`Subir parada ${i + 1}`} disabled={i === 0} onClick={() => mover(i, -1)}
                          className="grid size-10 place-items-center rounded-xl bg-slate-50 text-slate-600 ring-1 ring-slate-200 transition active:scale-95 disabled:opacity-30"><ChevronUp aria-hidden className="size-5" /></button>
                        <button aria-label={`Bajar parada ${i + 1}`} disabled={i === paradas.length - 1} onClick={() => mover(i, 1)}
                          className="grid size-10 place-items-center rounded-xl bg-slate-50 text-slate-600 ring-1 ring-slate-200 transition active:scale-95 disabled:opacity-30"><ChevronDown aria-hidden className="size-5" /></button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{p.direccion}</p>
                    {p.referencia && <p className="text-sm text-slate-400">{p.referencia}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={`tel:${p.telefono}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-oceano-50 px-3 text-sm font-bold text-oceano-800 transition active:scale-95">
                        <Phone aria-hidden className="size-4" /> Llamar
                      </a>
                      {p.estado === "programado" && !sinGuardar && (
                        <button onClick={() => setEntregando(p)} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 px-3 text-sm font-bold text-white shadow-sm transition active:scale-95">
                          <PackageCheck aria-hidden className="size-4" /> Entregado
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}

        {entregadosDia.length > 0 && (
          <details className="group rounded-3xl bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/[0.04]">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-extrabold">
              <CircleCheck aria-hidden className="size-5 text-emerald-600" /> Entregados este día ({entregadosDia.length})
              <ChevronDown aria-hidden className="ml-auto size-5 text-slate-400 transition group-open:rotate-180" />
            </summary>
            <ul className="mt-3 divide-y divide-slate-100">
              {entregadosDia.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-semibold">{p.poblador} · <span className="cifras">{litros(p.litros)}</span></span>
                  {p.estado_cilindro && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CILINDRO[p.estado_cilindro].clase}`}>{CILINDRO[p.estado_cilindro].texto}</span>}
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

function Dato({ v, k, icono: Icono }: { v: string; k: string; icono: LucideIcon }) {
  return (
    <div className="rounded-3xl bg-white p-3 shadow-tarjeta ring-1 ring-slate-900/[0.04]">
      <Icono aria-hidden className="mb-1 size-4 text-oceano-500" />
      <p className="cifras text-xl font-extrabold leading-tight text-oceano-950">{v}</p>
      <p className="text-xs font-semibold text-slate-500">{k}</p>
    </div>
  );
}

const OPCIONES_HIGIENE: { k: EstadoCilindro; I: LucideIcon; desc: string; color: string }[] = [
  { k: "limpio", I: CircleCheck, desc: "Sin sedimentos ni olores", color: "text-emerald-600" },
  { k: "aceptable", I: CircleAlert, desc: "Requiere limpieza pronto", color: "text-amber-600" },
  { k: "sucio", I: TriangleAlert, desc: "Sedimentos, algas u olor", color: "text-red-600" },
];

/** Registro rápido de la entrega con el estado de higiene del cilindro (hoja inferior, una mano). */
function HojaEntrega({ p, onCerrar, onConfirmar }:
  { p: Pedido; onCerrar: () => void; onConfirmar: (e: EstadoCilindro, obs: string) => Promise<void> }) {
  const [estado, setEstado] = useState<EstadoCilindro | null>(null);
  const [obs, setObs] = useState("");
  const [cargando, setCargando] = useState(false);
  return (
    <div className="fixed inset-0 z-[2000] flex items-end bg-oceano-950/50 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="titulo-entrega" onClick={onCerrar}>
      <div className="mx-auto w-full max-w-md animate-subir space-y-4 rounded-t-[2rem] bg-white p-5 pb-[max(env(safe-area-inset-bottom),24px)] shadow-flotante" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden className="mx-auto block h-1.5 w-12 rounded-full bg-slate-200" />
        <div>
          <h2 id="titulo-entrega" className="text-xl font-extrabold tracking-tight">Entrega a {p.poblador}</h2>
          <p className="cifras text-slate-500">{litros(p.litros)}{p.limpieza ? " · con limpieza de cilindro" : ""}</p>
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-2 font-bold">¿Cómo estaban los cilindros de almacenamiento?</legend>
          {OPCIONES_HIGIENE.map(({ k, I, desc, color }) => (
            <label key={k} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 transition ${estado === k ? "bg-oceano-50 ring-2 ring-oceano-500" : "ring-1 ring-slate-200"}`}>
              <input type="radio" name="hig" checked={estado === k} onChange={() => setEstado(k)} className="sr-only" />
              <I aria-hidden className={`size-6 shrink-0 ${color}`} />
              <span className="flex-1">
                <span className="block font-bold">{CILINDRO[k].texto}</span>
                <span className="block text-xs text-slate-500">{desc}</span>
              </span>
              <span aria-hidden className={`size-5 rounded-full ring-2 transition ${estado === k ? "bg-oceano-600 ring-oceano-600 shadow-[inset_0_0_0_3px_white]" : "ring-slate-300"}`} />
            </label>
          ))}
        </fieldset>
        <input aria-label="Observación" placeholder="Observación (opcional)" value={obs} onChange={(e) => setObs(e.target.value)}
          className="min-h-12 w-full rounded-2xl border border-slate-200 px-4" />
        <div className="grid grid-cols-2 gap-2">
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton variante="exito" disabled={!estado} cargando={cargando}
            onClick={async () => { setCargando(true); await onConfirmar(estado!, obs); setCargando(false); }}>Confirmar</Boton>
        </div>
      </div>
    </div>
  );
}
