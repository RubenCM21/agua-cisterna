"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";

export interface Marca { lat: number; lng: number; etiqueta?: string; color?: string; popup?: string }

const icono = (texto: string, color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};color:#fff;width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);
      display:grid;place-items:center;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)">
      <span style="transform:rotate(45deg);font:700 14px system-ui">${texto}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -30],
  });

function Encuadre({ puntos }: { puntos: [number, number][] }) {
  const mapa = useMap();
  const clave = JSON.stringify(puntos);
  useEffect(() => {
    const pts = JSON.parse(clave) as [number, number][];
    if (pts.length > 1) mapa.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 17 });
    else if (pts.length === 1) mapa.setView(pts[0], Math.max(mapa.getZoom(), 16));
  }, [clave, mapa]);
  return null;
}

function Selector({ onElegir }: { onElegir: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onElegir(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function MapaLeaflet({
  centro, marcas = [], linea, onElegir, alto = 320, encuadrar = true,
}: {
  centro: [number, number];
  marcas?: Marca[];
  linea?: [number, number][];
  onElegir?: (lat: number, lng: number) => void;
  alto?: number;
  encuadrar?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-slate-300" style={{ height: alto }}>
      <MapContainer center={centro} zoom={15} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {linea && linea.length > 1 && <Polyline positions={linea} pathOptions={{ color: "#0369a1", weight: 5, opacity: 0.8, dashArray: "8 6" }} />}
        {marcas.map((m, i) => (
          <Marker
            key={i}
            position={[m.lat, m.lng]}
            icon={icono(m.etiqueta ?? "", m.color ?? "#0369a1")}
            draggable={!!onElegir && marcas.length === 1}
            eventHandlers={onElegir ? { dragend: (e) => { const p = e.target.getLatLng(); onElegir(p.lat, p.lng); } } : undefined}
          >
            {m.popup && <Popup>{m.popup}</Popup>}
          </Marker>
        ))}
        {onElegir && <Selector onElegir={onElegir} />}
        {encuadrar && <Encuadre puntos={marcas.map((m) => [m.lat, m.lng])} />}
      </MapContainer>
    </div>
  );
}
