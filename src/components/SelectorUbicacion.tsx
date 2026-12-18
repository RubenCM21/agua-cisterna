"use client";
import { useState } from "react";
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

  return (
    <div className="space-y-3">
      <Boton type="button" variante="secundario" onClick={usarGps} cargando={buscando}>
        📍 Usar mi ubicación actual
      </Boton>
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}
      <Mapa
        centro={lat != null && lng != null ? [lat, lng] : LIMA}
        marcas={lat != null && lng != null ? [{ lat, lng, etiqueta: "🏠", color: "#0369a1" }] : []}
        onElegir={onCambiar}
        alto={280}
      />
      <p className="text-sm text-slate-600">
        {lat != null ? "✅ Ubicación marcada. Puedes arrastrar el pin para corregirla." : "Toca el mapa en el lugar exacto de tu vivienda."}
      </p>
    </div>
  );
}
