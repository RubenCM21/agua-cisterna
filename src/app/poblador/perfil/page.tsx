"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Signpost } from "lucide-react";
import { Avatar, Aviso, Boton, Cargando, Campo, Contenido, Encabezado, Tarjeta, Titulo } from "@/components/ui";
import { SelectorUbicacion } from "@/components/SelectorUbicacion";
import { actualizarUsuario, cerrarSesion, useSesion } from "@/lib/sesion";
import { rpc } from "@/lib/supabase";
import type { Usuario } from "@/lib/tipos";

export default function Perfil() {
  const sesion = useSesion("poblador");
  if (!sesion) return (<><Encabezado titulo="Mi casa" /><Contenido><Cargando /></Contenido></>);
  return <Formulario token={sesion.token} usuario={sesion.usuario} />;
}

function Formulario({ token, usuario }: { token: string; usuario: Usuario }) {
  const router = useRouter();
  const [f, setF] = useState({ direccion: usuario.direccion ?? "", referencia: usuario.referencia ?? "" });
  const [pos, setPos] = useState({ lat: usuario.lat, lng: usuario.lng });
  const [msg, setMsg] = useState<{ tipo: "error" | "exito"; texto: string } | null>(null);
  const [cargando, setCargando] = useState(false);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    try {
      const u = await rpc<Usuario>("actualizar_vivienda", { p_token: token, p_direccion: f.direccion, p_referencia: f.referencia, p_lat: pos.lat, p_lng: pos.lng });
      actualizarUsuario(u);
      setMsg({ tipo: "exito", texto: "Datos guardados. Tus próximos pedidos llegarán a esta ubicación." });
    } catch (err) {
      setMsg({ tipo: "error", texto: (err as Error).message });
    }
    setCargando(false);
  };

  return (
    <>
      <Encabezado titulo="Mi casa" subtitulo="Dónde y a quién entregamos el agua">
        <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
          <Avatar nombre={usuario.nombre} />
          <div className="min-w-0">
            <p className="truncate font-extrabold">{usuario.nombre}</p>
            <p className="cifras text-sm text-oceano-100">{usuario.telefono}</p>
          </div>
        </div>
      </Encabezado>
      <Contenido conNav>
        <form onSubmit={guardar} className="space-y-4">
          <Titulo>Ubicación de la vivienda</Titulo>
          <SelectorUbicacion lat={pos.lat} lng={pos.lng} onCambiar={(lat, lng) => setPos({ lat, lng })} />
          <Tarjeta className="space-y-5">
            <Campo id="dir" icono={MapPin} etiqueta="Dirección" value={f.direccion} onChange={(e) => setF({ ...f, direccion: e.target.value })} />
            <Campo id="ref" icono={Signpost} etiqueta="Referencia" value={f.referencia} onChange={(e) => setF({ ...f, referencia: e.target.value })} />
          </Tarjeta>
          {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
          <Boton type="submit" cargando={cargando}>Guardar cambios</Boton>
        </form>
        <Boton variante="peligro" onClick={async () => { await cerrarSesion(); router.replace("/"); }}>
          <LogOut aria-hidden className="size-5" /> Cerrar sesión
        </Boton>
      </Contenido>
    </>
  );
}
