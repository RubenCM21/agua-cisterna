"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Droplet, LogOut, MapPinned, Smartphone, Sparkles, Store } from "lucide-react";
import { Aviso, Boton, Cargando, Campo, Contenido, Encabezado, Tarjeta, Titulo } from "@/components/ui";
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

  if (!sesion || !c) return (<><Encabezado titulo="Tarifas y ajustes" /><Contenido>{msg ? <Aviso>{msg.texto}</Aviso> : <Cargando />}</Contenido></>);

  const num = (k: keyof Config) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value as unknown as number });
  const pl = Number(c.precio_litro) || 0;
  const ml = Number(c.monto_limpieza) || 0;

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true); setMsg(null);
    try {
      const n = await rpc<Config>("actualizar_config", {
        p_token: sesion.token, p_precio_litro: pl, p_monto_limpieza: ml,
        p_base_nombre: c.base_nombre, p_base_lat: c.base_lat, p_base_lng: c.base_lng, p_yape_numero: c.yape_numero,
      });
      setC(n);
      setMsg({ tipo: "exito", texto: "Tarifas guardadas. Se aplican a los pedidos nuevos; los ya pagados mantienen su precio." });
    } catch (err) { setMsg({ tipo: "error", texto: (err as Error).message }); }
    setCargando(false);
  };

  return (
    <>
      <Encabezado titulo="Tarifas y ajustes" subtitulo={`Actualizado: ${fecha(c.actualizado_en, true)}`}>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-oceano-100"><Droplet aria-hidden className="size-3.5" /> Precio por litro</p>
            <p className="cifras text-xl font-extrabold">{solesLitro(pl)}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-oceano-100"><Sparkles aria-hidden className="size-3.5" /> Limpieza (fijo)</p>
            <p className="cifras text-xl font-extrabold">{soles(ml)}</p>
          </div>
        </div>
      </Encabezado>
      <Contenido conNav>
        <form onSubmit={guardar} className="space-y-4">
          <Titulo>Tarifas vigentes</Titulo>
          <Tarjeta className="space-y-5">
            <Campo id="pl" icono={Droplet} etiqueta="Precio del litro de agua (S/)" type="number" inputMode="decimal" step="0.001" min="0.001" value={c.precio_litro} onChange={num("precio_litro")}
              ayuda={`Equivale a ${soles(pl * 200)} por cilindro de 200 L · ${soles(pl * 1000)} por m³.`} />
            <Campo id="ml" icono={Sparkles} etiqueta="Monto fijo por limpieza de cilindro (S/)" type="number" inputMode="decimal" step="0.50" min="0" value={c.monto_limpieza} onChange={num("monto_limpieza")}
              ayuda="Se suma una sola vez al pedido cuando el poblador elige “Agua y limpieza”." />
          </Tarjeta>

          <section className="animate-aparecer rounded-3xl bg-gradient-to-br from-oceano-50 to-cyan-50 p-5 ring-1 ring-oceano-100">
            <p className="text-sm font-extrabold text-oceano-900">Así verá el poblador tus precios</p>
            <table className="cifras mt-3 w-full overflow-hidden rounded-2xl bg-white text-sm shadow-sm">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th className="px-3 pb-1 pt-3 text-left font-semibold">Pedido</th>
                  <th className="px-3 pb-1 pt-3 text-right font-semibold">Solo agua</th>
                  <th className="px-3 pb-1 pt-3 text-right font-semibold">Agua + limpieza</th>
                </tr>
              </thead>
              <tbody>
                {[200, 500, 1000].map((l) => (
                  <tr key={l} className="border-t border-slate-100">
                    <td className="whitespace-nowrap px-3 py-2.5 font-bold">{l.toLocaleString("es-PE")} L</td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900">{soles(l * pl)}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-oceano-700">{soles(l * pl + ml)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <Titulo>Cobro y punto de salida</Titulo>
          <Tarjeta className="space-y-5">
            <Campo id="yp" icono={Smartphone} etiqueta="Número Yape / Plin para cobrar" inputMode="numeric" maxLength={9} value={c.yape_numero}
              onChange={(e) => setC({ ...c, yape_numero: e.target.value.replace(/\D/g, "") })} />
            <Campo id="bn" icono={Store} etiqueta="Nombre del punto de salida" value={c.base_nombre} onChange={(e) => setC({ ...c, base_nombre: e.target.value })} />
            <p className="flex items-start gap-2 text-sm text-slate-500"><MapPinned aria-hidden className="mt-0.5 size-4 shrink-0 text-oceano-500" /> La ruta se ordena por cercanía desde aquí. Toca el mapa o arrastra el camión.</p>
          </Tarjeta>
          <Mapa centro={[c.base_lat, c.base_lng]} marcas={[{ lat: c.base_lat, lng: c.base_lng, tipo: "camion" }]}
            onElegir={(lat, lng) => setC({ ...c, base_lat: lat, base_lng: lng })} alto={220} />
          {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
          <Boton type="submit" cargando={cargando}>Guardar cambios</Boton>
        </form>
        <Boton variante="peligro" onClick={async () => { await cerrarSesion(); router.replace("/"); }}><LogOut aria-hidden className="size-5" /> Cerrar sesión</Boton>
      </Contenido>
    </>
  );
}
