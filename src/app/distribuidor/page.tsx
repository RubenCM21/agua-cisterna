"use client";
import { useCallback, useEffect, useState } from "react";
import { Aviso, Boton, BotonLink, Cargando, Contenido, Encabezado, Fila, Insignia, Tarjeta, Vacio } from "@/components/ui";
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

  if (!sesion || !pedidos) return (<><Encabezado titulo="Pedidos" /><Contenido>{error ? <Aviso>{error}</Aviso> : <Cargando />}</Contenido></>);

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
      <Encabezado titulo="Pedidos" subtitulo={sesion.usuario.nombre} />
      <div className="sticky top-16 z-[999] bg-slate-50/95 backdrop-blur">
        <div role="tablist" aria-label="Estado de pedidos" className="mx-auto grid max-w-md grid-cols-3 gap-1 p-2">
          {PESTANAS.map((t) => (
            <button key={t.id} role="tab" aria-selected={pestana === t.id} onClick={() => setPestana(t.id)}
              className={`min-h-12 rounded-xl px-1 text-sm font-semibold ${pestana === t.id ? "bg-sky-700 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
              {t.texto} <span className={`ml-1 rounded-full px-1.5 ${pestana === t.id ? "bg-white/25" : "bg-slate-100"}`}>{conteo(t.id)}</span>
            </button>
          ))}
        </div>
      </div>
      <Contenido conNav>
        {error && <Aviso>{error}</Aviso>}
        {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
        {pestana === "confirmado" && lista.length > 0 && (
          <BotonLink href="/distribuidor/ruta">🚚 Ordenar la ruta de entrega</BotonLink>
        )}
        {lista.length === 0 ? (
          <Vacio titulo={pestana === "por_validar" ? "No hay pagos por revisar" : pestana === "confirmado" ? "No hay pedidos aceptados sin ruta" : "No hay entregas programadas"}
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
    <li>
      <Tarjeta className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-lg font-bold">{p.poblador}</p>
            <a href={`tel:${p.telefono}`} className="text-sky-800 underline">📞 {p.telefono}</a>
          </div>
          <Insignia estado={p.estado} />
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <Fila k="Pedido" v={<b>{litros(p.litros)}</b>} />
          <Fila k="Servicio" v={p.limpieza ? "💧 + 🧽 Agua y limpieza" : "💧 Solo agua"} />
          <Fila k="Dirección" v={p.direccion} />
          {p.referencia && <Fila k="Referencia" v={p.referencia} />}
          {p.fecha_programada && <Fila k="Atención" v={<b>{`${fecha(p.fecha_programada)} · ${hora(p.hora_programada)}`}{p.orden_ruta ? ` · parada #${p.orden_ruta}` : ""}</b>} />}
        </div>
        <div className={`rounded-xl p-3 ${p.estado === "por_validar" ? "bg-amber-50 ring-1 ring-amber-200" : "bg-slate-50"}`}>
          <Fila k="Monto pagado" v={<b className="text-lg">{soles(p.total)}</b>} />
          <Fila k={METODO[p.metodo_pago]} v={<span className="font-mono font-bold">{p.codigo_operacion}</span>} />
          <Fila k="Enviado" v={fecha(p.creado_en, true)} />
        </div>
        {p.estado === "por_validar" && (
          modo === "aceptar" ? (
            <div className="space-y-3 rounded-xl bg-emerald-50 p-3">
              <p className="font-semibold text-emerald-950">¿Cuándo lo atenderás?</p>
              <div className="flex gap-2">
                <input type="date" aria-label="Fecha de atención" value={dia} min={hoyLima()} onChange={(e) => setDia(e.target.value)}
                  className="min-h-12 flex-1 rounded-xl border-2 border-emerald-200 bg-white px-3" />
                <button type="button" onClick={() => setDia(hoyLima())} className={`min-h-12 rounded-xl px-3 text-sm font-semibold ring-1 ${dia === hoyLima() ? "bg-emerald-700 text-white ring-emerald-700" : "bg-white ring-emerald-300"}`}>Hoy</button>
                <button type="button" onClick={() => setDia(hoyLima(1))} className={`min-h-12 rounded-xl px-3 text-sm font-semibold ring-1 ${dia === hoyLima(1) ? "bg-emerald-700 text-white ring-emerald-700" : "bg-white ring-emerald-300"}`}>Mañana</button>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Hora de atención">
                {HORAS.map((h) => (
                  <button key={h} type="button" onClick={() => setHoraSel(h)} aria-pressed={horaSel === h}
                    className={`min-h-11 rounded-full px-3 text-sm font-semibold ring-1 ${horaSel === h ? "bg-emerald-700 text-white ring-emerald-700" : "bg-white ring-emerald-300"}`}>{h}</button>
                ))}
                <input type="time" aria-label="Otra hora" value={horaSel} onChange={(e) => setHoraSel(e.target.value)}
                  className="min-h-11 rounded-full border-2 border-emerald-200 bg-white px-3 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Boton variante="secundario" onClick={() => setModo("")}>Volver</Boton>
                <Boton variante="exito" disabled={!dia || !horaSel} cargando={cargando === "ok"} onClick={() => accion(true)}>Aceptar</Boton>
              </div>
            </div>
          ) : modo === "rechazar" ? (
            <div className="space-y-3 rounded-xl bg-red-50 p-3">
              <p className="font-semibold text-red-900">¿Por qué rechazas este pago?</p>
              <div className="flex flex-wrap gap-2">
                {MOTIVOS.map((m) => (
                  <button key={m} type="button" onClick={() => setMotivo(m)}
                    className={`min-h-10 rounded-full px-3 text-sm ring-1 ${motivo === m ? "bg-red-700 text-white ring-red-700" : "bg-white ring-red-300"}`}>{m}</button>
                ))}
              </div>
              <input aria-label="Otro motivo" placeholder="Otro motivo…" value={motivo} onChange={(e) => setMotivo(e.target.value)}
                className="min-h-12 w-full rounded-xl border-2 border-red-200 bg-white px-3" />
              <div className="grid grid-cols-2 gap-2">
                <Boton variante="secundario" onClick={() => setModo("")}>Volver</Boton>
                <Boton variante="peligro" disabled={!motivo.trim()} cargando={cargando === "no"} onClick={() => accion(false)}>Rechazar</Boton>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Boton variante="peligro" onClick={() => setModo("rechazar")}>✕ Rechazar</Boton>
              <Boton variante="exito" onClick={() => setModo("aceptar")}>✓ Aceptar</Boton>
            </div>
          )
        )}
      </Tarjeta>
    </li>
  );
}
