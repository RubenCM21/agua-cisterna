"use client";
import dynamic from "next/dynamic";

// Leaflet usa `window` al importarse: se carga solo en el navegador.
export const Mapa = dynamic(() => import("./MapaLeaflet"), {
  ssr: false,
  loading: () => <div className="h-[300px] animate-pulse rounded-3xl bg-gradient-to-br from-slate-200 to-slate-100" aria-label="Cargando mapa" />,
});
export type { Marca, TipoMarca } from "./MapaLeaflet";
