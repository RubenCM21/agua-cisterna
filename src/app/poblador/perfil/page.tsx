"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Aviso, Boton, Cargando, Campo, Contenido, Encabezado, Tarjeta } from "@/components/ui";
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
      <Encabezado titulo="Mi casa" subtitulo={`${usuario.nombre} · ${usuario.telefono}`} />
      <Contenido conNav>
        <form onSubmit={guardar} className="space-y-4">
          <SelectorUbicacion lat={pos.lat} lng={pos.lng} onCambiar={(lat, lng) => setPos({ lat, lng })} />
          <Campo id="dir" etiqueta="Dirección" value={f.direccion} onChange={(e) => setF({ ...f, direccion: e.target.value })} />
          <Campo id="ref" etiqueta="Referencia" value={f.referencia} onChange={(e) => setF({ ...f, referencia: e.target.value })} />
          {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
          <Boton type="submit" cargando={cargando}>Guardar cambios</Boton>
        </form>
        <Tarjeta>
          <Boton variante="peligro" onClick={async () => { await cerrarSesion(); router.replace("/"); }}>Cerrar sesión</Boton>
        </Tarjeta>
      </Contenido>
    </>
  );
}
