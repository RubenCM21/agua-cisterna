"use client";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clock, Droplets, History, MapPin, Sparkles, Truck } from "lucide-react";
import { Aviso, Boton, BotonLink, Cargando, Contenido, Encabezado, Fila, ICONO_ESTADO, Insignia, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { LineaTiempo } from "@/components/LineaTiempo";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { CILINDRO, ESTADOS, METODO, fecha, hora, litros, soles } from "@/lib/formato";
import type { Evento, Pedido } from "@/lib/tipos";

const EN_CURSO = ["por_validar", "confirmado", "programado"];

export default function InicioPoblador() {
  const sesion = useSesion("poblador");
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [error, setError] = useState("");
  const [cancelando, setCancelando] = useState(false);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  // Confirmación del registro: se muestra una vez, justo después de enviar el pedido.
  // (Se lee en un efecto: Next conserva el estado de las pantallas ya visitadas y los efectos se re-ejecutan al volver.)
  const [recienCreado, setRecienCreado] = useState<string | null>(null);
  useEffect(() => {
    const id = sessionStorage.getItem("aguaya_pedido_nuevo");
    if (!id) return;
    sessionStorage.removeItem("aguaya_pedido_nuevo");
    setRecienCreado(id); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  const cargar = useCallback(async () => {
    if (!sesion) return;
    try {
      const lista = await rpc<Pedido[]>("mis_pedidos", { p_token: sesion.token });
      setPedidos(lista);
      const activo = lista.find((p) => EN_CURSO.includes(p.estado)) ?? lista[0];
      if (activo) setEventos(await rpc<Evento[]>("eventos_pedido", { p_token: sesion.token, p_id: activo.id }));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [sesion]);

  useEffect(() => {
    cargar(); // eslint-disable-line react-hooks/set-state-in-effect
    const t = setInterval(cargar, 30000); // refresca el estado cada 30 s
    return () => clearInterval(t);
  }, [cargar]);

  const nombre = sesion?.usuario.nombre.split(" ")[0] ?? "";
  const encabezado = (
    <Encabezado titulo={`Hola, ${nombre} 👋`} subtitulo={sesion?.usuario.direccion ?? ""} />
  );

  if (!sesion || pedidos === null) return (<>{encabezado}<Contenido>{error ? <Aviso>{error}</Aviso> : <Cargando />}</Contenido></>);

  const activo = pedidos.find((p) => EN_CURSO.includes(p.estado));
  const ultimo = pedidos[0];
  const historial = pedidos.filter((p) => p !== activo);

  const cancelar = async () => {
    if (!activo) return;
    setCancelando(true);
    try {
      await rpc("cancelar_pedido", { p_token: sesion.token, p_id: activo.id });
      setConfirmarCancelar(false);
      await cargar();
    } catch (e) {
      setError((e as Error).message);
    }
    setCancelando(false);
  };

  return (
    <>
      {encabezado}
      <Contenido conNav>
        {error && <Aviso>{error}</Aviso>}
        {recienCreado && activo?.estado === "por_validar" && (
          <Aviso tipo="exito">
            <b>Pedido #{recienCreado} registrado.</b> Pagaste {soles(activo.total)}. Te mostraremos aquí si fue aceptado o rechazado.
          </Aviso>
        )}

        {activo ? (
          <>
            <TarjetaEstado p={activo} />
            <Tarjeta>
              <p className="mb-4 text-base font-extrabold">Seguimiento</p>
              <LineaTiempo actual={activo.estado} eventos={eventos} />
            </Tarjeta>
            <Tarjeta>
              <p className="mb-2 text-base font-extrabold">Pago</p>
              <Fila k="Agua" v={soles(activo.monto_agua)} />
              {activo.limpieza && <Fila k="Limpieza de cilindro" v={soles(activo.monto_limpieza)} />}
              <Fila k="N.º de operación" v={activo.codigo_operacion} />
              <div className="mt-2 border-t border-dashed border-slate-200 pt-2">
                <Fila k="Total pagado" v={`${soles(activo.total)} · ${METODO[activo.metodo_pago]}`} fuerte />
              </div>
              {activo.estado === "por_validar" && (
                <div className="mt-3">
                  {confirmarCancelar ? (
                    <div className="animate-aparecer space-y-3 rounded-2xl bg-red-50 p-4 ring-1 ring-red-100">
                      <p className="font-semibold text-red-900">¿Seguro que quieres cancelar? El distribuidor te devolverá el pago.</p>
                      <div className="grid grid-cols-2 gap-2">
                        <Boton variante="secundario" onClick={() => setConfirmarCancelar(false)}>No</Boton>
                        <Boton variante="peligro" onClick={cancelar} cargando={cancelando}>Sí, cancelar</Boton>
                      </div>
                    </div>
                  ) : (
                    <Boton variante="fantasma" onClick={() => setConfirmarCancelar(true)}>Cancelar pedido</Boton>
                  )}
                </div>
              )}
            </Tarjeta>
          </>
        ) : (
          <section className="relative animate-aparecer overflow-hidden rounded-3xl bg-gradient-to-br from-oceano-700 via-oceano-600 to-cyan-600 p-6 text-white shadow-flotante">
            <span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
            <span aria-hidden className="absolute -bottom-12 right-10 size-28 rounded-full bg-cyan-300/20" />
            {ultimo?.estado === "rechazado" && (
              <div className="relative mb-4 rounded-2xl bg-white/15 p-3 text-sm ring-1 ring-white/20">
                Tu último pedido (#{ultimo.id}) fue rechazado: <b>{ultimo.motivo_rechazo}</b>. Puedes pedir de nuevo.
              </div>
            )}
            <span className="relative grid size-14 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20"><Droplets aria-hidden className="size-7" /></span>
            <p className="relative mt-4 text-2xl font-extrabold tracking-tight">¿Necesitas agua?</p>
            <p className="relative mt-1 text-oceano-100">Pide en menos de un minuto y paga por Yape o Plin.</p>
            <BotonLink href="/poblador/pedir" variante="secundario" className="relative mt-5 !ring-0">Pedir agua ahora</BotonLink>
          </section>
        )}

        <Titulo>Mis pedidos anteriores</Titulo>
        {historial.length === 0 ? (
          <Vacio icono={History} titulo="Aún no tienes pedidos anteriores" texto="Aquí verás el historial de tus entregas." />
        ) : (
          <ul className="space-y-2.5">
            {historial.map((p) => {
              const Icono = ICONO_ESTADO[p.estado];
              return (
                <li key={p.id} className="flex animate-aparecer items-center gap-3 rounded-3xl bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/[0.04]">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${ESTADOS[p.estado].clase}`}><Icono aria-hidden className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="cifras font-extrabold">{litros(p.litros)}{p.limpieza ? " + limpieza" : ""} · {soles(p.total)}</p>
                    <p className="text-sm text-slate-500">#{p.id} · {fecha(p.entregado_en ?? p.creado_en)}</p>
                    {p.estado === "rechazado" && p.motivo_rechazo && <p className="text-sm text-red-700">Motivo: {p.motivo_rechazo}</p>}
                    {p.estado_cilindro && (
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${CILINDRO[p.estado_cilindro].clase}`}>
                        Cilindro: {CILINDRO[p.estado_cilindro].texto}
                      </span>
                    )}
                  </div>
                  <Insignia estado={p.estado} />
                </li>
              );
            })}
          </ul>
        )}
      </Contenido>
    </>
  );
}

/** Tarjeta principal: qué pidió, en qué estado está y, si ya fue aceptado, cuándo llega. */
function TarjetaEstado({ p }: { p: Pedido }) {
  const Icono = ICONO_ESTADO[p.estado];
  return (
    <section className="animate-aparecer overflow-hidden rounded-3xl bg-white shadow-tarjeta ring-1 ring-slate-900/[0.04]">
      <div className="flex items-start gap-4 p-5">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-oceano-600 to-cyan-600 text-white shadow-boton">
          <Icono aria-hidden className="size-7" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-slate-500">Pedido #{p.id}</p>
            <Insignia estado={p.estado} />
          </div>
          <p className="cifras text-3xl font-extrabold tracking-tight text-oceano-950">{litros(p.litros)}</p>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">
            {p.limpieza ? <><Sparkles aria-hidden className="size-4 text-cyan-600" /> Agua + limpieza de cilindro</> : <><Droplets aria-hidden className="size-4 text-oceano-600" /> Solo agua</>}
          </p>
        </div>
      </div>
      {p.fecha_programada ? (
        <div className="relative border-t-2 border-dashed border-slate-200 bg-gradient-to-br from-indigo-50 to-oceano-50 p-5">
          <span aria-hidden className="absolute -left-3 -top-3 size-6 rounded-full bg-fondo" />
          <span aria-hidden className="absolute -right-3 -top-3 size-6 rounded-full bg-fondo" />
          <p className="text-sm font-bold text-indigo-900">Pedido aceptado. Entrega programada para el</p>
          <p className="sr-only">{fecha(p.fecha_programada)} · {hora(p.hora_programada)}</p>
          <div className="mt-2 grid grid-cols-[1fr_auto] gap-2" aria-hidden>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white p-3 shadow-sm">
              <CalendarDays className="size-6 text-oceano-600" />
              <span className="text-lg font-extrabold capitalize leading-tight text-slate-900">{fecha(p.fecha_programada)}</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white p-3 shadow-sm">
              <Clock className="size-6 text-oceano-600" />
              <span className="cifras text-lg font-extrabold text-slate-900">{hora(p.hora_programada)}</span>
            </div>
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm text-indigo-950">
            <Truck aria-hidden className="size-4 shrink-0" />
            {p.orden_ruta ? `Eres la parada #${p.orden_ruta} de la ruta. ` : ""}Ten tus cilindros listos.
          </p>
        </div>
      ) : (
        <div className="border-t border-slate-100 bg-amber-50/60 px-5 py-4 text-sm font-medium text-amber-900">{ESTADOS[p.estado].ayuda}</div>
      )}
      {p.direccion && (
        <p className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
          <MapPin aria-hidden className="size-4 shrink-0 text-slate-400" /> {p.direccion}
        </p>
      )}
    </section>
  );
}
