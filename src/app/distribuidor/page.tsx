"use client";
import { useCallback, useEffect, useState } from "react";
import { Aviso, Boton, BotonLink, Cargando, Contenido, Encabezado, Fila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { METODO, fecha, litros, soles } from "@/lib/formato";
import type { Pedido } from "@/lib/tipos";

type Pestana = "por_validar" | "confirmado" | "programado";
const PESTANAS: { id: Pestana; texto: string }[] = [
  { id: "por_validar", texto: "Validar" },
  { id: "confirmado", texto: "Programar" },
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

  const validar = async (p: Pedido, aprobar: boolean, motivo?: string) => {
    setError(""); setAviso("");
    try {
      await rpc("validar_pedido", { p_token: sesion.token, p_id: p.id, p_aprobar: aprobar, p_motivo: motivo ?? null });
      setAviso(aprobar ? `Pago de ${p.poblador} aprobado. Ya puedes incluirlo en la ruta.` : `Pedido #${p.id} rechazado.`);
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
          <BotonLink href="/distribuidor/ruta">🚚 Armar ruta con {lista.length} pedido{lista.length > 1 ? "s" : ""}</BotonLink>
        )}
        {lista.length === 0 ? (
          <Vacio titulo={pestana === "por_validar" ? "No hay pagos por revisar" : pestana === "confirmado" ? "No hay pedidos por programar" : "No hay entregas programadas"}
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

function TarjetaPedido({ p, onValidar }: { p: Pedido; onValidar: (p: Pedido, ok: boolean, motivo?: string) => Promise<void> }) {
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [cargando, setCargando] = useState<"" | "ok" | "no">("");

  const accion = async (ok: boolean) => {
    setCargando(ok ? "ok" : "no");
    await onValidar(p, ok, motivo);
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
          <Fila k="Pedido" v={<b>{p.cilindros} cil. · {litros(p.litros)}</b>} />
          {p.limpieza && <Fila k="Limpieza" v="🧽 Sí" />}
          <Fila k="Dirección" v={p.direccion} />
          {p.referencia && <Fila k="Referencia" v={p.referencia} />}
          {p.fecha_programada && <Fila k="Entrega" v={`${fecha(p.fecha_programada)} · parada #${p.orden_ruta}`} />}
        </div>
        <div className={`rounded-xl p-3 ${p.estado === "por_validar" ? "bg-amber-50 ring-1 ring-amber-200" : "bg-slate-50"}`}>
          <Fila k="Monto pagado" v={<b className="text-lg">{soles(p.total)}</b>} />
          <Fila k={METODO[p.metodo_pago]} v={<span className="font-mono font-bold">{p.codigo_operacion}</span>} />
          <Fila k="Enviado" v={fecha(p.creado_en, true)} />
        </div>
        {p.estado === "por_validar" && (
          rechazando ? (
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
                <Boton variante="secundario" onClick={() => setRechazando(false)}>Volver</Boton>
                <Boton variante="peligro" disabled={!motivo.trim()} cargando={cargando === "no"} onClick={() => accion(false)}>Rechazar</Boton>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Boton variante="peligro" onClick={() => setRechazando(true)}>✕ Rechazar</Boton>
              <Boton variante="exito" cargando={cargando === "ok"} onClick={() => accion(true)}>✓ Aprobar pago</Boton>
            </div>
          )
        )}
      </Tarjeta>
    </li>
  );
}
