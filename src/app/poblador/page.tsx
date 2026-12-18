"use client";
import { useCallback, useEffect, useState } from "react";
import { Aviso, Boton, BotonLink, Cargando, Contenido, Encabezado, Fila, Insignia, Tarjeta, Vacio } from "@/components/ui";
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

  if (!sesion || pedidos === null) return (<><Encabezado titulo="Mi pedido" /><Contenido>{error ? <Aviso>{error}</Aviso> : <Cargando />}</Contenido></>);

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
      <Encabezado titulo={`Hola, ${sesion.usuario.nombre.split(" ")[0]}`} subtitulo={sesion.usuario.direccion ?? ""} />
      <Contenido conNav>
        {error && <Aviso>{error}</Aviso>}
        {recienCreado && activo?.estado === "por_validar" && (
          <Aviso tipo="exito">
            <b>✅ Pedido #{recienCreado} registrado.</b> Pagaste {soles(activo.total)}. Te mostraremos aquí si fue aceptado o rechazado.
          </Aviso>
        )}

        {activo ? (
          <Tarjeta className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm text-slate-600">Pedido #{activo.id}</p>
                <p className="text-2xl font-bold">{litros(activo.litros)}</p>
                <p className="text-slate-700">{activo.limpieza ? "Agua + limpieza de cilindro" : "Solo agua"}</p>
              </div>
              <Insignia estado={activo.estado} />
            </div>
            {activo.fecha_programada && (
              <div className="rounded-xl bg-indigo-50 p-4 text-indigo-950">
                <p className="text-sm">✅ Pedido aceptado. Entrega programada para el</p>
                <p className="text-xl font-bold capitalize">{fecha(activo.fecha_programada)} · {hora(activo.hora_programada)}</p>
                <p className="text-sm">
                  {activo.orden_ruta ? `Eres la parada #${activo.orden_ruta} de la ruta. ` : ""}Ten tus cilindros listos.
                </p>
              </div>
            )}
            <p className="text-slate-700">{ESTADOS[activo.estado].ayuda}</p>
            <LineaTiempo actual={activo.estado} eventos={eventos} />
            <div className="border-t border-slate-200 pt-3">
              <Fila k="Agua" v={soles(activo.monto_agua)} />
              {activo.limpieza && <Fila k="Limpieza de cilindro" v={soles(activo.monto_limpieza)} />}
              <Fila k="Total pagado" v={<b>{`${soles(activo.total)} · ${METODO[activo.metodo_pago]}`}</b>} />
              <Fila k="N.º de operación" v={activo.codigo_operacion} />
            </div>
            {activo.estado === "por_validar" && (
              confirmarCancelar ? (
                <div className="space-y-2 rounded-xl bg-red-50 p-3">
                  <p className="font-medium text-red-900">¿Seguro que quieres cancelar? El distribuidor te devolverá el pago.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Boton variante="secundario" onClick={() => setConfirmarCancelar(false)}>No</Boton>
                    <Boton variante="peligro" onClick={cancelar} cargando={cancelando}>Sí, cancelar</Boton>
                  </div>
                </div>
              ) : (
                <Boton variante="fantasma" onClick={() => setConfirmarCancelar(true)}>Cancelar pedido</Boton>
              )
            )}
          </Tarjeta>
        ) : (
          <Tarjeta className="space-y-4 text-center">
            {ultimo?.estado === "rechazado" && (
              <Aviso>Tu último pedido (#{ultimo.id}) fue rechazado: {ultimo.motivo_rechazo}. Puedes pedir de nuevo.</Aviso>
            )}
            <div aria-hidden className="text-5xl">💧</div>
            <p className="text-xl font-bold">¿Necesitas agua?</p>
            <p className="text-slate-600">Pide en menos de un minuto y paga por Yape o Plin.</p>
            <BotonLink href="/poblador/pedir">Pedir agua ahora</BotonLink>
          </Tarjeta>
        )}

        <h2 className="pt-2 text-lg font-bold">Mis pedidos anteriores</h2>
        {historial.length === 0 ? (
          <Vacio titulo="Aún no tienes pedidos anteriores" />
        ) : (
          <ul className="space-y-2">
            {historial.map((p) => (
              <li key={p.id}>
                <Tarjeta className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{litros(p.litros)}{p.limpieza ? " + limpieza" : ""} · {soles(p.total)}</p>
                    <p className="text-sm text-slate-600">#{p.id} · {fecha(p.entregado_en ?? p.creado_en)}</p>
                    {p.estado === "rechazado" && p.motivo_rechazo && <p className="text-sm text-red-800">Motivo: {p.motivo_rechazo}</p>}
                    {p.estado_cilindro && (
                      <span className={`mt-1 inline-block rounded px-2 text-xs font-medium ${CILINDRO[p.estado_cilindro].clase}`}>
                        Cilindro: {CILINDRO[p.estado_cilindro].texto}
                      </span>
                    )}
                  </div>
                  <Insignia estado={p.estado} />
                </Tarjeta>
              </li>
            ))}
          </ul>
        )}
      </Contenido>
    </>
  );
}
