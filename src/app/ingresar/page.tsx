"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, Smartphone } from "lucide-react";
import { Aviso, Boton, Campo, Contenido, Encabezado, Tarjeta } from "@/components/ui";
import { rpc } from "@/lib/supabase";
import { guardarSesion, inicioDe } from "@/lib/sesion";
import type { Sesion } from "@/lib/tipos";

export default function Ingresar() {
  const router = useRouter();
  const [telefono, setTelefono] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^9\d{8}$/.test(telefono)) return setError("Escribe tu celular de 9 dígitos (empieza con 9).");
    if (!/^\d{4}$/.test(pin)) return setError("La clave tiene 4 números.");
    setCargando(true);
    try {
      const s = await rpc<Sesion>("iniciar_sesion", { p_telefono: telefono, p_pin: pin });
      guardarSesion(s);
      router.replace(inicioDe(s.usuario.rol));
    } catch (err) {
      setError((err as Error).message);
      setCargando(false);
    }
  };

  return (
    <>
      <Encabezado titulo="Ingresar" subtitulo="Con tu celular y tu clave de 4 números" atras="/" />
      <Contenido>
        <Tarjeta>
        <form onSubmit={enviar} className="space-y-5" noValidate>
          <Campo id="tel" icono={Smartphone} etiqueta="Número de celular" inputMode="numeric" autoComplete="tel-national" maxLength={9}
            placeholder="9XXXXXXXX" value={telefono} onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ""))} autoFocus />
          <Campo id="pin" icono={KeyRound} etiqueta="Clave de 4 números" type="password" inputMode="numeric" autoComplete="current-password"
            maxLength={4} placeholder="••••" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
          {error && <Aviso>{error}</Aviso>}
          <Boton type="submit" cargando={cargando}>Ingresar</Boton>
        </form>
        </Tarjeta>
        <p className="pt-2 text-center text-slate-600">
          ¿Es tu primera vez? <Link href="/registro" className="font-bold text-oceano-700 underline decoration-oceano-300 underline-offset-4">Crea tu cuenta</Link>
        </p>
      </Contenido>
    </>
  );
}
