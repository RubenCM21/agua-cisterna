"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Aviso, Boton, Cargando, Campo, Contenido, Encabezado, Tarjeta } from "@/components/ui";
import { Mapa } from "@/components/Mapa";
import { cerrarSesion, useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { fecha, soles, solesLitro } from "@/lib/formato";
import type { Config } from "@/lib/tipos";

export default function Tarifas() {
  const sesion = useSesion("distribuidor");
  const router = useRouter();
  const [c, setC] = useState<Config | null>(null);
  const [msg, setMsg] = useState<{ tipo: "error" | "exito"; texto: string } | null>(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => { rpc<Config>("obtener_config").then(setC).catch((e) => setMsg({ tipo: "error", texto: e.message })); }, []);

  if (!sesion || !c) return (<><Encabezado titulo="Tarifas" /><Contenido>{msg ? <Aviso>{msg.texto}</Aviso> : <Cargando />}</Contenido></>);

  const num = (k: keyof Config) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value as unknown as number });

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true); setMsg(null);
    try {
      const n = await rpc<Config>("actualizar_config", {
        p_token: sesion.token, p_precio_litro: Number(c.precio_litro), p_monto_limpieza: Number(c.monto_limpieza),
        p_base_nombre: c.base_nombre, p_base_lat: c.base_lat, p_base_lng: c.base_lng, p_yape_numero: c.yape_numero,
      });
      setC(n);
      setMsg({ tipo: "exito", texto: "Tarifas guardadas. Se aplican a los pedidos nuevos; los ya pagados mantienen su precio." });
    } catch (err) { setMsg({ tipo: "error", texto: (err as Error).message }); }
    setCargando(false);
  };

  return (
    <>
      <Encabezado titulo="Tarifas y ajustes" subtitulo={`Actualizado: ${fecha(c.actualizado_en, true)}`} />
      <Contenido conNav>
        <form onSubmit={guardar} className="space-y-4">
          <Tarjeta className="space-y-4">
            <h2 className="text-lg font-bold">Tarifas vigentes</h2>
            <Campo id="pl" etiqueta="Precio del litro de agua (S/)" type="number" inputMode="decimal" step="0.001" min="0.001" value={c.precio_litro} onChange={num("precio_litro")}
              ayuda={`Equivale a ${soles(Number(c.precio_litro) * 200)} por cilindro de 200 L · ${soles(Number(c.precio_litro) * 1000)} por m³.`} />
            <Campo id="ml" etiqueta="Monto fijo por limpieza de cilindro (S/)" type="number" inputMode="decimal" step="0.50" min="0" value={c.monto_limpieza} onChange={num("monto_limpieza")}
              ayuda="Se suma una sola vez al pedido cuando el poblador elige “Agua y limpieza”." />
            <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              Ejemplo: 500 L solo agua = <b>{soles(500 * Number(c.precio_litro))}</b> · 500 L + limpieza = <b>{soles(500 * Number(c.precio_litro) + Number(c.monto_limpieza))}</b>
              <span className="block text-slate-500">Precio actual: {solesLitro(c.precio_litro)} por litro.</span>
            </div>
            <Campo id="yp" etiqueta="Número Yape / Plin para cobrar" inputMode="numeric" maxLength={9} value={c.yape_numero}
              onChange={(e) => setC({ ...c, yape_numero: e.target.value.replace(/\D/g, "") })} />
          </Tarjeta>
          <Tarjeta className="space-y-3">
            <h2 className="text-lg font-bold">Punto de salida del camión</h2>
            <p className="text-sm text-slate-600">La ruta se ordena por cercanía desde aquí. Toca el mapa o arrastra el camión.</p>
            <Campo id="bn" etiqueta="Nombre del punto" value={c.base_nombre} onChange={(e) => setC({ ...c, base_nombre: e.target.value })} />
            <Mapa centro={[c.base_lat, c.base_lng]} marcas={[{ lat: c.base_lat, lng: c.base_lng, etiqueta: "🚚", color: "#0f172a" }]}
              onElegir={(lat, lng) => setC({ ...c, base_lat: lat, base_lng: lng })} alto={240} />
          </Tarjeta>
          {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
          <Boton type="submit" cargando={cargando}>Guardar cambios</Boton>
        </form>
        <Boton variante="peligro" onClick={async () => { await cerrarSesion(); router.replace("/"); }}>Cerrar sesión</Boton>
      </Contenido>
    </>
  );
}
