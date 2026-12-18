"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Aviso, Boton, BotonLink, Cargando, Campo, Contenido, Encabezado, Fila, Tarjeta } from "@/components/ui";
import { useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import { litros, soles, solesLitro } from "@/lib/formato";
import type { Config, Pedido } from "@/lib/tipos";

const METODOS = [
  { id: "yape", texto: "Yape" },
  { id: "plin", texto: "Plin" },
  { id: "transferencia", texto: "Transferencia" },
] as const;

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
        accion={paso === 2 ? <button onClick={() => setPaso(1)} className="min-h-11 rounded-lg px-3 hover:bg-sky-600">Atrás</button> : undefined} />
      <Contenido conNav>
        {paso === 1 ? (
          <>
            <Tarjeta className="space-y-4">
              <p className="text-lg font-semibold" id="lbl-litros">¿Cuántos litros necesitas?</p>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Cantidades frecuentes">
                {[200, 500, 1000, 2000].map((n) => (
                  <button key={n} type="button" onClick={() => cambiar(n)} aria-pressed={litrosPedido === n}
                    className={`min-h-12 rounded-xl font-semibold ring-2 ${litrosPedido === n ? "bg-sky-700 text-white ring-sky-700" : "bg-white ring-slate-200"}`}>
                    {n >= 1000 ? `${n / 1000} mil` : n} L
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3" role="group" aria-labelledby="lbl-litros">
                <button type="button" aria-label="Quitar 100 litros" onClick={() => cambiar(litrosPedido - 100)}
                  disabled={litrosPedido <= config.litros_minimo}
                  className="grid size-14 shrink-0 place-items-center rounded-2xl bg-sky-100 text-3xl font-bold text-sky-800 disabled:opacity-40">−</button>
                <label className="flex-1 text-center">
                  <span className="sr-only">Litros</span>
                  <input type="number" inputMode="numeric" min={config.litros_minimo} max={config.litros_maximo} step={50}
                    value={litrosPedido || ""} onChange={(e) => setLitrosPedido(Number(e.target.value.replace(/\D/g, "")))}
                    className="w-full bg-transparent text-center text-5xl font-extrabold tabular-nums focus:outline-none" />
                  <span className="block text-slate-600">litros</span>
                </label>
                <button type="button" aria-label="Agregar 100 litros" onClick={() => cambiar(litrosPedido + 100)}
                  disabled={litrosPedido >= config.litros_maximo}
                  className="grid size-14 shrink-0 place-items-center rounded-2xl bg-sky-700 text-3xl font-bold text-white disabled:opacity-40">+</button>
              </div>
              <p className={`text-center text-sm ${litrosValidos ? "text-slate-600" : "font-medium text-red-700"}`}>
                {litrosValidos
                  ? `Precio: ${solesLitro(config.precio_litro)} por litro · un cilindro común tiene ~200 L`
                  : `Pide entre ${config.litros_minimo} y ${config.litros_maximo.toLocaleString("es-PE")} litros.`}
              </p>
            </Tarjeta>

            <fieldset className="space-y-2">
              <legend className="mb-1 text-lg font-semibold">¿Qué servicio necesitas?</legend>
              {[
                { v: false, t: "💧 Solo agua", d: `${litros(litrosPedido)} × ${solesLitro(config.precio_litro)}` },
                { v: true, t: "💧 + 🧽 Agua y limpieza del cilindro", d: `Lavado y desinfección antes de llenar. Monto fijo adicional de ${soles(config.monto_limpieza)}.` },
              ].map((o) => (
                <label key={String(o.v)} className={`flex cursor-pointer items-start gap-4 rounded-2xl p-4 ring-2 transition ${limpieza === o.v ? "bg-sky-50 ring-sky-600" : "bg-white ring-slate-200"}`}>
                  <input type="radio" name="servicio" checked={limpieza === o.v} onChange={() => setLimpieza(o.v)} className="mt-1 size-6 accent-sky-700" />
                  <span>
                    <span className="block text-lg font-semibold">{o.t}</span>
                    <span className="block text-slate-600">{o.d}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <Tarjeta>
              <Fila k={`Agua (${litros(litrosPedido)} × ${solesLitro(config.precio_litro)})`} v={soles(montoAgua)} />
              {limpieza && <Fila k="Limpieza de cilindro (monto fijo)" v={soles(montoLimp)} />}
              <div className="mt-2 border-t border-slate-200 pt-2"><Fila k="Total a pagar" v={soles(total)} fuerte /></div>
            </Tarjeta>
            <Boton onClick={() => setPaso(2)} disabled={!litrosValidos}>Continuar al pago · {soles(total)}</Boton>
          </>
        ) : (
          <form onSubmit={enviar} className="space-y-4" noValidate>
            <Tarjeta className="space-y-3 bg-sky-50">
              <p className="text-lg font-semibold">1. Paga {soles(total)}</p>
              <div className="flex items-center justify-between rounded-xl bg-white p-3 ring-1 ring-sky-200">
                <div>
                  <p className="text-sm text-slate-600">Yape / Plin al número</p>
                  <p className="text-2xl font-bold tracking-wider">{config.yape_numero}</p>
                </div>
                <button type="button" onClick={copiar} className="min-h-11 rounded-lg px-3 font-semibold text-sky-800 ring-1 ring-sky-300">
                  {copiado ? "¡Copiado!" : "Copiar"}
                </button>
              </div>
            </Tarjeta>

            <Tarjeta className="space-y-4">
              <p className="text-lg font-semibold">2. Cuéntanos cómo pagaste</p>
              <fieldset>
                <legend className="sr-only">Método de pago</legend>
                <div className="grid grid-cols-3 gap-2">
                  {METODOS.map((m) => (
                    <label key={m.id} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl text-center font-semibold ring-2
                      ${metodo === m.id ? "bg-sky-700 text-white ring-sky-700" : "bg-white ring-slate-300"}`}>
                      <input type="radio" name="metodo" value={m.id} checked={metodo === m.id} onChange={() => setMetodo(m.id)} className="sr-only" />
                      {m.texto}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Campo id="op" etiqueta="Número de operación" inputMode="numeric" placeholder="Ej. 00012345" value={codigo}
                onChange={(e) => setCodigo(e.target.value)} ayuda="Lo encuentras en el comprobante de tu pago." />
            </Tarjeta>

            <Tarjeta>
              <Fila k="Agua" v={litros(litrosPedido)} />
              <Fila k="Limpieza de cilindro" v={limpieza ? "Sí" : "No"} />
              <Fila k="Entrega en" v={sesion.usuario.direccion} />
              <div className="mt-2 border-t border-slate-200 pt-2"><Fila k="Total" v={soles(total)} fuerte /></div>
            </Tarjeta>
            {error && <Aviso>{error}</Aviso>}
            <Boton type="submit" cargando={cargando}>Enviar pedido</Boton>
            <p className="text-center text-sm text-slate-600">Al enviar verás tu pedido registrado. El distribuidor verificará tu pago y aquí verás si fue aceptado, con la fecha y hora de entrega.</p>
          </form>
        )}
      </Contenido>
    </>
  );
}
