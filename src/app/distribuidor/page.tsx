"use client";
import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, Check, ClipboardCheck, Clock, Droplets, Hourglass, MapPin, Phone, Route, Signpost, Sparkles, X } from "lucide-react";
import { Avatar, Aviso, Boton, BotonLink, Cargando, Chip, Contenido, Encabezado, Insignia, Vacio } from "@/components/ui";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { METODO, fecha, hora, hoyLima, litros, soles } from "@/lib/formato";
import type { Pedido } from "@/lib/tipos";

type Pestana = "por_validar" | "confirmado" | "programado";
const PESTANAS: { id: Pestana; texto: string }[] = [
  { id: "por_validar", texto: "Validar" },
  { id: "confirmado", texto: "Aceptados" },
  { id: "programado", texto: "En ruta" },
];
const MOTIVOS = ["Pago no recibido", "Monto incorrecto", "N.º de operación no coincide", "Fuera de zona de reparto"];

export default function PedidosDistribuidor() {
  const sesion = useSesion("distribuidor");
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [pestana, setPestana] = useState<Pestana>("por_validar");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const cargar = useCallback(async () => {
    if (!sesion) return;
    try {
      setPedidos(await rpc<Pedido[]>("listar_pedidos", { p_token: sesion.token, p_estados: ["por_validar", "confirmado", "programado"] }));
    } catch (e) { setError((e as Error).message); }
  }, [sesion]);

  useEffect(() => {
    cargar(); // eslint-disable-line react-hooks/set-state-in-effect
    const t = setInterval(cargar, 30000);
    return () => clearInterval(t);
  }, [cargar]);

  const hoy = hoyLima();
  const deHoy = (pedidos ?? []).filter((p) => p.estado !== "por_validar" && p.fecha_programada === hoy);
  const resumen = [
    { k: "Por validar", v: String((pedidos ?? []).filter((p) => p.estado === "por_validar").length), I: Hourglass },
    { k: "Entregas hoy", v: String(deHoy.length), I: CalendarCheck },
    { k: "Litros hoy", v: litros(deHoy.reduce((s, p) => s + p.litros, 0)), I: Droplets },
  ];

  const encabezado = (
    <Encabezado titulo="Pedidos" subtitulo={sesion?.usuario.nombre ?? ""}>
      <div className="grid grid-cols-3 gap-2">
        {resumen.map(({ k, v, I }) => (
          <div key={k} className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur">
            <I aria-hidden className="mb-1 size-4 text-cyan-300" />
            <p className="cifras text-xl font-extrabold leading-none">{pedidos ? v : "–"}</p>
            <p className="mt-1 text-[11px] font-semibold text-oceano-100">{k}</p>
          </div>
        ))}
      </div>
    </Encabezado>
  );

  if (!sesion || !pedidos) return (<>{encabezado}<Contenido>{error ? <Aviso>{error}</Aviso> : <Cargando />}</Contenido></>);

  const conteo = (e: Pestana) => pedidos.filter((p) => p.estado === e).length;
  const lista = pedidos.filter((p) => p.estado === pestana);

  const validar = async (p: Pedido, aprobar: boolean, extra: { motivo?: string; fecha?: string; hora?: string }) => {
    setError(""); setAviso("");
    try {
      await rpc("validar_pedido", {
        p_token: sesion.token, p_id: p.id, p_aprobar: aprobar, p_motivo: extra.motivo ?? null,
        p_fecha: extra.fecha ?? null, p_hora: extra.hora ?? null,
      });
      setAviso(aprobar ? `Pedido de ${p.poblador} aceptado para el ${fecha(extra.fecha!)} a las ${extra.hora}. Ya aparece en la ruta de ese día.` : `Pedido #${p.id} rechazado. El poblador verá el motivo.`);
      await cargar();
    } catch (e) { setError((e as Error).message); }
  };

  return (
    <>
      {encabezado}
      <div className="sticky top-0 z-[999] bg-fondo/90 backdrop-blur-xl">
        <div role="tablist" aria-label="Estado de pedidos" className="mx-auto grid max-w-md grid-cols-3 gap-1 px-4 py-2">
          {PESTANAS.map((t) => {
            const activo = pestana === t.id;
            return (
              <button key={t.id} role="tab" aria-selected={activo} onClick={() => setPestana(t.id)}
                className={`flex min-h-12 items-center justify-center gap-1.5 rounded-2xl text-sm font-extrabold transition
                  ${activo ? "bg-white text-oceano-800 shadow-tarjeta ring-1 ring-slate-900/5" : "text-slate-500 hover:text-slate-800"}`}>
                {t.texto}
                <span className={`cifras min-w-6 rounded-full px-1.5 text-xs leading-6 ${activo ? "bg-oceano-600 text-white" : "bg-slate-200 text-slate-600"}`}>{conteo(t.id)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <Contenido conNav>
        {error && <Aviso>{error}</Aviso>}
        {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
        {pestana !== "por_validar" && lista.length > 0 && (
          <BotonLink href="/distribuidor/ruta" variante="suave"><Route aria-hidden className="size-5" /> Ordenar la ruta de entrega</BotonLink>
        )}
        {lista.length === 0 ? (
          <Vacio icono={ClipboardCheck}
            titulo={pestana === "por_validar" ? "No hay pagos por revisar" : pestana === "confirmado" ? "No hay pedidos aceptados sin ruta" : "No hay entregas en ruta"}
            texto="Esta lista se actualiza sola cada 30 segundos." />
        ) : (
          <ul className="space-y-3">
            {lista.map((p) => <TarjetaPedido key={p.id} p={p} onValidar={validar} />)}
          </ul>
        )}
      </Contenido>
    </>
  );
}

const HORAS = ["08:00", "10:00", "12:00", "14:00", "16:00"];

function TarjetaPedido({ p, onValidar }:
  { p: Pedido; onValidar: (p: Pedido, ok: boolean, extra: { motivo?: string; fecha?: string; hora?: string }) => Promise<void> }) {
  const [modo, setModo] = useState<"" | "aceptar" | "rechazar">("");
  const [motivo, setMotivo] = useState("");
  const [dia, setDia] = useState(() => hoyLima(1));
  const [horaSel, setHoraSel] = useState("10:00");
  const [cargando, setCargando] = useState<"" | "ok" | "no">("");

  const accion = async (ok: boolean) => {
    setCargando(ok ? "ok" : "no");
    await onValidar(p, ok, ok ? { fecha: dia, hora: horaSel } : { motivo });
    setCargando("");
  };

  return (
    <li className="animate-aparecer overflow-hidden rounded-3xl bg-white shadow-tarjeta ring-1 ring-slate-900/[0.04]">
      <div className="flex items-center gap-3 p-4 pb-3">
        <Avatar nombre={p.poblador ?? "?"} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-extrabold">{p.poblador}</p>
          <a href={`tel:${p.telefono}`} className="cifras inline-flex items-center gap-1 text-sm font-semibold text-oceano-700">
            <Phone aria-hidden className="size-3.5" /> {p.telefono}
          </a>
        </div>
        <Insignia estado={p.estado} />
      </div>

      <div className="mx-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-oceano-50 p-3">
          <p className="text-xs font-semibold text-oceano-700">Pedido</p>
          <p className="cifras text-xl font-extrabold text-oceano-950">{litros(p.litros)}</p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-500">Servicio</p>
          <p className="flex items-center gap-1.5 pt-1 text-sm font-extrabold text-slate-800">
            {p.limpieza ? <><Sparkles aria-hidden className="size-4 text-cyan-600" /> Agua y limpieza</> : <><Droplets aria-hidden className="size-4 text-oceano-600" /> Solo agua</>}
          </p>
        </div>
      </div>

      <div className="space-y-1.5 px-4 py-3 text-sm text-slate-600">
        <p className="flex items-start gap-2"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-400" /> {p.direccion}</p>
        {p.referencia && <p className="flex items-start gap-2"><Signpost aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-400" /> {p.referencia}</p>}
        {p.fecha_programada && (
          <p className="flex items-center gap-2 font-bold text-slate-900">
            <Clock aria-hidden className="size-4 shrink-0 text-oceano-600" />
            Atención: {`${fecha(p.fecha_programada)} · ${hora(p.hora_programada)}`}{p.orden_ruta ? ` · parada #${p.orden_ruta}` : ""}
          </p>
        )}
      </div>

      <div className={`mx-4 mb-4 rounded-2xl p-3 ${p.estado === "por_validar" ? "bg-amber-50 ring-1 ring-amber-200" : "bg-slate-50"}`}>
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-slate-600">Monto pagado</span>
          <span className="cifras text-xl font-extrabold">{soles(p.total)}</span>
        </div>
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-slate-500">{METODO[p.metodo_pago]} · {fecha(p.creado_en, true)}</span>
          <span className="cifras font-mono font-bold text-slate-900">{p.codigo_operacion}</span>
        </div>
      </div>

      {p.estado === "por_validar" && (
        <div className="border-t border-slate-100 bg-slate-50/50 p-4">
          {modo === "aceptar" ? (
            <div className="animate-aparecer space-y-3">
              <p className="font-extrabold text-slate-900">¿Cuándo lo atenderás?</p>
              <div className="flex gap-2">
                <input type="date" aria-label="Fecha de atención" value={dia} min={hoyLima()} onChange={(e) => setDia(e.target.value)}
                  className="min-h-11 flex-1 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold" />
                <Chip activo={dia === hoyLima()} onClick={() => setDia(hoyLima())}>Hoy</Chip>
                <Chip activo={dia === hoyLima(1)} onClick={() => setDia(hoyLima(1))}>Mañana</Chip>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Hora de atención">
                {HORAS.map((h) => <Chip key={h} activo={horaSel === h} onClick={() => setHoraSel(h)} className="cifras">{h}</Chip>)}
                <input type="time" aria-label="Otra hora" value={horaSel} onChange={(e) => setHoraSel(e.target.value)}
                  className="min-h-11 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold" />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Boton variante="secundario" onClick={() => setModo("")}>Volver</Boton>
                <Boton variante="exito" disabled={!dia || !horaSel} cargando={cargando === "ok"} onClick={() => accion(true)}>Aceptar</Boton>
              </div>
            </div>
          ) : modo === "rechazar" ? (
            <div className="animate-aparecer space-y-3">
              <p className="font-extrabold text-red-900">¿Por qué rechazas este pago?</p>
              <div className="flex flex-wrap gap-2">
                {MOTIVOS.map((m) => (
                  <button key={m} type="button" onClick={() => setMotivo(m)} aria-pressed={motivo === m}
                    className={`min-h-10 rounded-full px-3 text-sm font-semibold transition ${motivo === m ? "bg-red-600 text-white" : "bg-white text-red-800 ring-1 ring-red-200"}`}>{m}</button>
                ))}
              </div>
              <input aria-label="Otro motivo" placeholder="Otro motivo…" value={motivo} onChange={(e) => setMotivo(e.target.value)}
                className="min-h-12 w-full rounded-2xl border border-red-200 bg-white px-4" />
              <div className="grid grid-cols-2 gap-2">
                <Boton variante="secundario" onClick={() => setModo("")}>Volver</Boton>
                <Boton variante="peligro" disabled={!motivo.trim()} cargando={cargando === "no"} onClick={() => accion(false)}>Rechazar</Boton>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Boton variante="peligro" onClick={() => setModo("rechazar")}><X aria-hidden className="size-5" /> Rechazar</Boton>
              <Boton variante="exito" onClick={() => setModo("aceptar")}><Check aria-hidden className="size-5" /> Aceptar</Boton>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
