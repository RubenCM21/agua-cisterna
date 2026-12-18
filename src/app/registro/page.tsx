"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Home, KeyRound, MapPin, Signpost, Smartphone, User } from "lucide-react";
import { Aviso, Boton, Campo, Contenido, Encabezado, Tarjeta } from "@/components/ui";
import { SelectorUbicacion } from "@/components/SelectorUbicacion";
import { rpc } from "@/lib/supabase";
import { guardarSesion } from "@/lib/sesion";
import type { Sesion } from "@/lib/tipos";

export default function Registro() {
  const router = useRouter();
  const [paso, setPaso] = useState<1 | 2>(1);
  const [f, setF] = useState({ nombre: "", telefono: "", pin: "", direccion: "", referencia: "" });
  const [pos, setPos] = useState<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const siguiente = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.nombre.trim().length < 3) er.nombre = "Escribe tu nombre y apellido.";
    if (!/^9\d{8}$/.test(f.telefono)) er.telefono = "Debe tener 9 dígitos y empezar con 9.";
    if (!/^\d{4}$/.test(f.pin)) er.pin = "Elige 4 números que recuerdes.";
    setErrores(er);
    if (!Object.keys(er).length) setPaso(2);
  };

  const crear = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.direccion.trim().length < 3) er.direccion = "Escribe tu dirección (Mz., Lote, AA.HH.).";
    if (pos.lat == null) er.mapa = "Marca tu vivienda en el mapa.";
    setErrores(er);
    if (Object.keys(er).length) return;
    setCargando(true);
    setError("");
    try {
      const s = await rpc<Sesion>("registrar_poblador", {
        p_nombre: f.nombre, p_telefono: f.telefono, p_pin: f.pin, p_direccion: f.direccion,
        p_referencia: f.referencia, p_lat: pos.lat, p_lng: pos.lng,
      });
      guardarSesion(s);
      router.replace("/poblador");
    } catch (err) {
      setError((err as Error).message);
      setCargando(false);
    }
  };

  return (
    <>
      <Encabezado titulo="Crear cuenta" subtitulo={`Paso ${paso} de 2 · ${paso === 1 ? "Tus datos" : "Tu vivienda"}`} atras={paso === 1 ? "/" : undefined}
        accion={paso === 2 ? <button onClick={() => setPaso(1)} className="min-h-11 rounded-full px-4 text-sm font-bold ring-1 ring-white/30 hover:bg-white/10">Atrás</button> : undefined}>
        <div className="grid grid-cols-2 gap-2" aria-hidden>
          {[{ n: 1, t: "Tus datos", I: User }, { n: 2, t: "Tu vivienda", I: Home }].map(({ n, t, I }) => (
            <div key={n} className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-bold transition ${paso >= n ? "bg-white text-oceano-800" : "bg-white/10 text-white/70"}`}>
              <I className="size-4" /> {t}
            </div>
          ))}
        </div>
      </Encabezado>
      <Contenido>
        {paso === 1 ? (
          <Tarjeta>
          <form onSubmit={siguiente} className="space-y-5" noValidate>
            <Campo id="nombre" icono={User} etiqueta="Nombre y apellido" autoComplete="name" value={f.nombre} onChange={set("nombre")} error={errores.nombre} autoFocus />
            <Campo id="tel" icono={Smartphone} etiqueta="Número de celular" inputMode="numeric" maxLength={9} autoComplete="tel-national" placeholder="9XXXXXXXX"
              value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value.replace(/\D/g, "") })}
              ayuda="Con este número ingresarás a la app." error={errores.telefono} />
            <Campo id="pin" icono={KeyRound} etiqueta="Crea una clave de 4 números" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password"
              value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, "") })} error={errores.pin} />
            <Boton type="submit">Continuar</Boton>
          </form>
          </Tarjeta>
        ) : (
          <form onSubmit={crear} className="space-y-5" noValidate>
            <div className="space-y-2">
              <p className="px-1 text-base font-extrabold text-slate-900">¿Dónde entregamos el agua?</p>
              <SelectorUbicacion lat={pos.lat} lng={pos.lng} onCambiar={(lat, lng) => setPos({ lat, lng })} />
              {errores.mapa && <p className="text-sm font-medium text-red-700">{errores.mapa}</p>}
            </div>
            <Tarjeta className="space-y-5">
            <Campo id="dir" icono={MapPin} etiqueta="Dirección" placeholder="Mz. B Lt. 4, AA.HH. Nueva Rinconada" value={f.direccion} onChange={set("direccion")} error={errores.direccion} />
            <Campo id="ref" icono={Signpost} etiqueta="Referencia (opcional)" placeholder="Frente a la losa deportiva" value={f.referencia} onChange={set("referencia")}
              ayuda="Ayuda al chofer a encontrar tu casa." />
            </Tarjeta>
            {error && <Aviso>{error}</Aviso>}
            <Boton type="submit" cargando={cargando}>Crear mi cuenta</Boton>
          </form>
        )}
      </Contenido>
    </>
  );
}
