"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Droplet, MapPin, Minus, Plus, Receipt, Sparkles, Wallet } from "lucide-react";
import { Aviso, Boton, BotonLink, Cargando, Campo, Contenido, Encabezado, Fila, Tarjeta } from "@/components/ui";
import { Tanque } from "@/components/Tanque";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { litros, soles, solesLitro } from "@/lib/formato";
import type { Config, Pedido } from "@/lib/tipos";

const METODOS = [
  { id: "yape", texto: "Yape", color: "from-fuchsia-600 to-purple-700" },
  { id: "plin", texto: "Plin", color: "from-teal-600 to-cyan-700" },
  { id: "transferencia", texto: "Transferencia", color: "from-oceano-600 to-oceano-800" },
] as const;

const ATAJOS = [200, 500, 1000, 2000];

export default function Pedir() {
  const sesion = useSesion("poblador");
  const router = useRouter();
  const [config, setConfig] = useState<Config | null>(null);
  const [paso, setPaso] = useState<1 | 2>(1);
  const [litrosPedido, setLitrosPedido] = useState(500);
  const [limpieza, setLimpieza] = useState(false);
  const [metodo, setMetodo] = useState<(typeof METODOS)[number]["id"]>("yape");
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [enCurso, setEnCurso] = useState<Pedido | null>(null);

  useEffect(() => {
    rpc<Config>("obtener_config").then(setConfig).catch((e) => setError(e.message));
  }, []);

  // Un pedido a la vez: si ya hay uno en curso, se avisa antes de llenar nada.
  useEffect(() => {
    if (!sesion) return;
    rpc<Pedido[]>("mis_pedidos", { p_token: sesion.token })
      .then((l) => setEnCurso(l.find((p) => ["por_validar", "confirmado", "programado"].includes(p.estado)) ?? null))
      .catch(() => {});
  }, [sesion]);

  if (!sesion || !config) return (<><Encabezado titulo="Pedir agua" atras="/poblador" /><Contenido>{error ? <Aviso>{error}</Aviso> : <Cargando />}</Contenido></>);

  if (enCurso) return (
    <>
      <Encabezado titulo="Pedir agua" atras="/poblador" />
      <Contenido conNav>
        <Aviso tipo="info">Ya tienes el pedido #{enCurso.id} en curso. Podrás pedir de nuevo cuando lo recibas.</Aviso>
        <BotonLink href="/poblador">Ver mi pedido</BotonLink>
      </Contenido>
    </>
  );

  const montoAgua = Math.round(litrosPedido * config.precio_litro * 100) / 100;
  const montoLimp = limpieza ? Number(config.monto_limpieza) : 0;
  const total = montoAgua + montoLimp;
  const litrosValidos = litrosPedido >= config.litros_minimo && litrosPedido <= config.litros_maximo;
  const cambiar = (n: number) => setLitrosPedido(Math.max(config.litros_minimo, Math.min(config.litros_maximo, n)));
  const capacidad = Math.max(2000, Math.ceil(litrosPedido / 1000) * 1000);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (codigo.trim().length < 4) return setError("Escribe el número de operación que aparece en tu comprobante.");
    setError("");
    setCargando(true);
    try {
      const nuevo = await rpc<Pedido>("crear_pedido", { p_token: sesion.token, p_litros: litrosPedido, p_limpieza: limpieza, p_metodo_pago: metodo, p_codigo_operacion: codigo });
      sessionStorage.setItem("aguaya_pedido_nuevo", String(nuevo.id));
      router.replace("/poblador");
    } catch (err) {
      setError((err as Error).message);
      setCargando(false);
    }
  };

  const copiar = async () => {
    await navigator.clipboard?.writeText(config.yape_numero).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <>
      <Encabezado titulo="Pedir agua" subtitulo={`Paso ${paso} de 2 · ${paso === 1 ? "Litros y servicio" : "Paga y confirma"}`}
        atras={paso === 1 ? "/poblador" : undefined}
        accion={paso === 2 ? <button onClick={() => setPaso(1)} className="min-h-11 rounded-full px-4 text-sm font-bold ring-1 ring-white/30 hover:bg-white/10">Atrás</button> : undefined}>
        <div className="flex gap-1.5" aria-hidden>
          {[1, 2].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full transition ${paso >= n ? "bg-cyan-300" : "bg-white/20"}`} />)}
        </div>
      </Encabezado>
      <Contenido conNav>
        {paso === 1 ? (
          <>
            <Tarjeta className="space-y-5">
              <p className="text-lg font-extrabold tracking-tight" id="lbl-litros">¿Cuántos litros necesitas?</p>
              <div className="flex items-center gap-4">
                <Tanque litros={litrosValidos ? litrosPedido : 0} capacidad={capacidad} />
                <div className="flex-1 space-y-3" role="group" aria-labelledby="lbl-litros">
                  <label className="block">
                    <span className="sr-only">Litros</span>
                    <input type="number" inputMode="numeric" min={config.litros_minimo} max={config.litros_maximo} step={50}
                      value={litrosPedido || ""} onChange={(e) => setLitrosPedido(Number(e.target.value.replace(/\D/g, "")))}
                      className="cifras w-full bg-transparent text-5xl font-extrabold tracking-tight text-oceano-950 focus:outline-none" />
                    <span className="text-sm font-semibold text-slate-500">litros</span>
                  </label>
                  <div className="flex gap-2">
                    <button type="button" aria-label="Quitar 100 litros" onClick={() => cambiar(litrosPedido - 100)} disabled={litrosPedido <= config.litros_minimo}
                      className="grid size-13 place-items-center rounded-2xl bg-oceano-50 text-oceano-800 ring-1 ring-oceano-100 transition active:scale-95 disabled:opacity-40">
                      <Minus aria-hidden className="size-6" strokeWidth={2.75} />
                    </button>
                    <button type="button" aria-label="Agregar 100 litros" onClick={() => cambiar(litrosPedido + 100)} disabled={litrosPedido >= config.litros_maximo}
                      className="grid size-13 place-items-center rounded-2xl bg-gradient-to-br from-oceano-600 to-oceano-800 text-white shadow-boton transition active:scale-95 disabled:opacity-40">
                      <Plus aria-hidden className="size-6" strokeWidth={2.75} />
                    </button>
                  </div>
                  <p className="text-xs font-medium text-slate-500">Un cilindro común ≈ 200 L</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Cantidades frecuentes">
                {ATAJOS.map((n) => (
                  <button key={n} type="button" onClick={() => cambiar(n)} aria-pressed={litrosPedido === n}
                    className={`cifras min-h-12 rounded-2xl text-sm font-extrabold transition active:scale-95 ${litrosPedido === n ? "bg-oceano-700 text-white shadow-boton" : "bg-slate-50 text-slate-700 ring-1 ring-inset ring-slate-200"}`}>
                    {n >= 1000 ? `${n / 1000} mil` : n} L
                  </button>
                ))}
              </div>
              {!litrosValidos && (
                <p className="text-sm font-semibold text-red-700">Pide entre {config.litros_minimo} y {config.litros_maximo.toLocaleString("es-PE")} litros.</p>
              )}
            </Tarjeta>

            <fieldset className="space-y-3">
              <legend className="mb-2 px-1 text-base font-extrabold tracking-tight">¿Qué servicio necesitas?</legend>
              {[
                { v: false, t: "Solo agua", d: `${litros(litrosPedido)} × ${solesLitro(config.precio_litro)} por litro`, I: Droplet, precio: soles(montoAgua) },
                { v: true, t: "Agua y limpieza del cilindro", d: `Lavado y desinfección antes de llenar. Monto fijo adicional de ${soles(config.monto_limpieza)}.`, I: Sparkles, precio: `+ ${soles(config.monto_limpieza)}` },
              ].map((o) => (
                <label key={String(o.v)} className={`flex cursor-pointer items-start gap-3.5 rounded-3xl p-4 transition active:scale-[0.99]
                  ${limpieza === o.v ? "bg-white shadow-tarjeta ring-2 ring-oceano-500" : "bg-white/70 ring-1 ring-slate-200"}`}>
                  <input type="radio" name="servicio" checked={limpieza === o.v} onChange={() => setLimpieza(o.v)} className="sr-only" />
                  <span className={`grid size-12 shrink-0 place-items-center rounded-2xl transition ${limpieza === o.v ? "bg-gradient-to-br from-oceano-600 to-cyan-600 text-white shadow-boton" : "bg-slate-100 text-slate-500"}`}>
                    <o.I aria-hidden className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-base font-extrabold leading-tight">{o.t}</span>
                      <span className="cifras shrink-0 text-sm font-extrabold text-oceano-700">{o.precio}</span>
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-slate-500">{o.d}</span>
                  </span>
                  <span aria-hidden className={`mt-1 grid size-6 shrink-0 place-items-center rounded-full ring-2 transition ${limpieza === o.v ? "bg-oceano-600 ring-oceano-600 text-white" : "ring-slate-300"}`}>
                    {limpieza === o.v && <Check className="size-4" strokeWidth={3} />}
                  </span>
                </label>
              ))}
            </fieldset>

            <ResumenTotal agua={montoAgua} limpieza={montoLimp} total={total} litrosTxt={litros(litrosPedido)} precioLitro={solesLitro(config.precio_litro)} />
            <Boton onClick={() => setPaso(2)} disabled={!litrosValidos}>Continuar al pago · {soles(total)}</Boton>
          </>
        ) : (
          <form onSubmit={enviar} className="space-y-4" noValidate>
            <section className="relative animate-aparecer overflow-hidden rounded-3xl bg-gradient-to-br from-oceano-900 to-oceano-700 p-5 text-white shadow-flotante">
              <span aria-hidden className="absolute -right-8 -top-10 size-32 rounded-full bg-white/10" />
              <p className="flex items-center gap-2 text-sm font-bold text-oceano-100"><Wallet aria-hidden className="size-4" /> 1. Paga por adelantado</p>
              <p className="cifras mt-1 text-4xl font-extrabold tracking-tight">{soles(total)}</p>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur">
                <div>
                  <p className="text-xs font-semibold text-oceano-100">Yape / Plin al número</p>
                  <p className="cifras text-2xl font-extrabold tracking-wider">{config.yape_numero}</p>
                </div>
                <button type="button" onClick={copiar} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-bold text-oceano-800 transition active:scale-95">
                  {copiado ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}{copiado ? "¡Copiado!" : "Copiar"}
                </button>
              </div>
            </section>

            <Tarjeta className="space-y-4">
              <p className="flex items-center gap-2 text-base font-extrabold"><Receipt aria-hidden className="size-5 text-oceano-600" /> 2. Cuéntanos cómo pagaste</p>
              <fieldset>
                <legend className="sr-only">Método de pago</legend>
                <div className="grid grid-cols-3 gap-2">
                  {METODOS.map((m) => (
                    <label key={m.id} className={`flex min-h-13 cursor-pointer items-center justify-center rounded-2xl text-center text-sm font-extrabold transition active:scale-95
                      ${metodo === m.id ? `bg-gradient-to-br ${m.color} text-white shadow-boton` : "bg-slate-50 text-slate-700 ring-1 ring-inset ring-slate-200"}`}>
                      <input type="radio" name="metodo" value={m.id} checked={metodo === m.id} onChange={() => setMetodo(m.id)} className="sr-only" />
                      {m.texto}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Campo id="op" icono={Receipt} etiqueta="Número de operación" inputMode="numeric" placeholder="Ej. 00012345" value={codigo}
                onChange={(e) => setCodigo(e.target.value)} ayuda="Lo encuentras en el comprobante de tu pago." />
            </Tarjeta>

            <Tarjeta>
              <p className="mb-2 text-base font-extrabold">Resumen</p>
              <Fila k="Agua" v={litros(litrosPedido)} />
              <Fila k="Limpieza de cilindro" v={limpieza ? "Sí" : "No"} />
              <div className="flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">
                <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-oceano-600" />
                <span><b className="text-slate-800">Entrega en:</b> {sesion.usuario.direccion}</span>
              </div>
              <div className="mt-3 border-t border-dashed border-slate-200 pt-2"><Fila k="Total" v={soles(total)} fuerte /></div>
            </Tarjeta>
            {error && <Aviso>{error}</Aviso>}
            <Boton type="submit" cargando={cargando}>Enviar pedido</Boton>
            <p className="px-2 text-center text-sm text-slate-500">Al enviar verás tu pedido registrado. El distribuidor verificará tu pago y aquí verás si fue aceptado, con la fecha y hora de entrega.</p>
          </form>
        )}
      </Contenido>
    </>
  );
}

function ResumenTotal({ agua, limpieza, total, litrosTxt, precioLitro }:
  { agua: number; limpieza: number; total: number; litrosTxt: string; precioLitro: string }) {
  return (
    <Tarjeta>
      <Fila k={`Agua (${litrosTxt} × ${precioLitro})`} v={soles(agua)} />
      {limpieza > 0 && <Fila k="Limpieza de cilindro (monto fijo)" v={soles(limpieza)} />}
      <div className="mt-2 border-t border-dashed border-slate-200 pt-2"><Fila k="Total a pagar" v={soles(total)} fuerte /></div>
    </Tarjeta>
  );
}
