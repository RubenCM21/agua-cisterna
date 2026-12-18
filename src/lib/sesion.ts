"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Rol, Sesion, Usuario } from "./tipos";
import { rpc } from "./supabase";

const CLAVE = "aguaya_sesion";

export function leerSesion(): Sesion | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(CLAVE) || "null");
  } catch {
    return null;
  }
}

export function guardarSesion(s: Sesion) {
  localStorage.setItem(CLAVE, JSON.stringify(s));
}

export function actualizarUsuario(u: Usuario) {
  const s = leerSesion();
  if (s) guardarSesion({ ...s, usuario: u });
}

export async function cerrarSesion() {
  const s = leerSesion();
  localStorage.removeItem(CLAVE);
  if (s) await rpc("cerrar_sesion", { p_token: s.token }).catch(() => {});
}

export const inicioDe = (rol: Rol) => (rol === "distribuidor" ? "/distribuidor" : "/poblador");

/** Protege una pantalla: si no hay sesión o el rol no coincide, redirige. */
export function useSesion(rol: Rol) {
  const router = useRouter();
  const [sesion, setSesion] = useState<Sesion | null>(null);
  useEffect(() => {
    const s = leerSesion();
    if (!s) router.replace("/ingresar");
    else if (s.usuario.rol !== rol) router.replace(inicioDe(s.usuario.rol));
    else setSesion(s); // eslint-disable-line react-hooks/set-state-in-effect
  }, [rol, router]);
  return sesion;
}
