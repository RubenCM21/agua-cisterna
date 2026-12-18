"use client";
import dynamic from "next/dynamic";

// Leaflet usa `window` al importarse: se carga solo en el navegador.
export const Mapa = dynamic(() => import("./MapaLeaflet"), {
  ssr: false,
  loading: () => <div className="h-[320px] animate-pulse rounded-2xl bg-slate-200" aria-label="Cargando mapa" />,
});
export type { Marca } from "./MapaLeaflet";
