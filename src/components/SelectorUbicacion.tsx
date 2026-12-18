"use client";
import { useState } from "react";
import { CircleCheck, LocateFixed, MousePointerClick } from "lucide-react";
import { Mapa } from "./Mapa";
import { Boton } from "./ui";

const LIMA: [number, number] = [-12.1520, -76.9500];

/** Paso de ubicación: GPS en un toque + ajuste manual tocando el mapa o arrastrando el pin. */
export function SelectorUbicacion({ lat, lng, onCambiar }:
  { lat: number | null; lng: number | null; onCambiar: (lat: number, lng: number) => void }) {
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");

  const usarGps = () => {
    if (!navigator.geolocation) return setError("Tu celular no permite obtener la ubicación. Toca el mapa para marcar tu casa.");
    setBuscando(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (p) => { onCambiar(p.coords.latitude, p.coords.longitude); setBuscando(false); },
      () => { setError("No pudimos obtener tu ubicación. Toca el mapa para marcar tu casa."); setBuscando(false); },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const marcada = lat != null && lng != null;
  return (
    <div className="space-y-3">
      <div className="relative">
        <Mapa centro={marcada ? [lat, lng] : LIMA} marcas={marcada ? [{ lat, lng, tipo: "casa" }] : []} onElegir={onCambiar} alto={260} />
        <div className={`pointer-events-none absolute inset-x-3 bottom-3 z-[500] flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold shadow-tarjeta backdrop-blur
          ${marcada ? "bg-emerald-50/95 text-emerald-900" : "bg-white/95 text-slate-700"}`}>
          {marcada ? <CircleCheck aria-hidden className="size-4 shrink-0 text-emerald-600" /> : <MousePointerClick aria-hidden className="size-4 shrink-0 text-oceano-600" />}
          {marcada ? "Ubicación marcada. Puedes arrastrar el pin para corregirla." : "Toca el mapa en el lugar exacto de tu vivienda."}
        </div>
      </div>
      <Boton type="button" variante="suave" onClick={usarGps} cargando={buscando}>
        {!buscando && <LocateFixed aria-hidden className="size-5" />} Usar mi ubicación actual
      </Boton>
      {error && <p className="text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}
