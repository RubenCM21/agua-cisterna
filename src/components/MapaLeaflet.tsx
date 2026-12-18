"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Fragment, useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type TipoMarca = "casa" | "camion" | "parada" | "parada-hecha";
export interface Marca { lat: number; lng: number; tipo?: TipoMarca; etiqueta?: string; popup?: string }

const SVG_CASA = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z"/></svg>`;
const SVG_CAMION = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62L18.3 8.38A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>`;

const COLORES: Record<TipoMarca, string> = {
  casa: "linear-gradient(135deg,#1772ee,#0891b2)",
  camion: "linear-gradient(135deg,#0f2752,#144aad)",
  parada: "linear-gradient(135deg,#1772ee,#105bd6)",
  "parada-hecha": "linear-gradient(135deg,#10b981,#047857)",
};

const icono = (m: Marca) => {
  const tipo = m.tipo ?? "parada";
  const contenido = tipo === "casa" ? SVG_CASA : tipo === "camion" ? SVG_CAMION : `<span style="font:800 14px var(--font-jakarta),system-ui">${m.etiqueta ?? ""}</span>`;
  return L.divIcon({
    className: "",
    html: `<div style="position:relative;width:38px;height:46px">
      <div style="position:absolute;left:50%;bottom:0;width:14px;height:5px;transform:translateX(-50%);border-radius:50%;background:rgba(15,39,82,.25);filter:blur(1px)"></div>
      <div style="position:absolute;left:2px;top:0;width:34px;height:34px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);
        background:${COLORES[tipo]};border:3px solid #fff;box-shadow:0 6px 14px -4px rgba(15,39,82,.5);display:grid;place-items:center">
        <div style="transform:rotate(45deg);color:#fff;display:grid;place-items:center">${contenido}</div>
      </div></div>`,
    iconSize: [38, 46],
    iconAnchor: [19, 44],
    popupAnchor: [0, -40],
  });
};

function Encuadre({ puntos }: { puntos: [number, number][] }) {
  const mapa = useMap();
  const clave = JSON.stringify(puntos);
  useEffect(() => {
    const pts = JSON.parse(clave) as [number, number][];
    if (pts.length > 1) mapa.fitBounds(L.latLngBounds(pts), { padding: [44, 44], maxZoom: 17 });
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
    <div className="relative isolate overflow-hidden rounded-3xl shadow-tarjeta ring-1 ring-slate-900/5" style={{ height: alto }}>
      <MapContainer center={centro} zoom={15} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false} zoomControl={false} preferCanvas={false} renderer={L.svg({ padding: 1 })}>
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {linea && linea.length > 1 && (
          // La clave recrea la línea cuando cambia el recorrido (Leaflet no siempre redibuja tras reencuadrar).
          <Fragment key={JSON.stringify(linea)}>
            <Polyline positions={linea} pathOptions={{ color: "#ffffff", weight: 9, opacity: 0.9 }} />
            <Polyline positions={linea} pathOptions={{ color: "#105bd6", weight: 5, opacity: 0.95, dashArray: "1 10", lineCap: "round" }} />
          </Fragment>
        )}
        {marcas.map((m, i) => (
          <Marker key={i} position={[m.lat, m.lng]} icon={icono(m)}
            draggable={!!onElegir && marcas.length === 1}
            eventHandlers={onElegir ? { dragend: (e) => { const p = e.target.getLatLng(); onElegir(p.lat, p.lng); } } : undefined}>
            {m.popup && <Popup>{m.popup}</Popup>}
          </Marker>
        ))}
        {onElegir && <Selector onElegir={onElegir} />}
        {encuadrar && <Encuadre puntos={marcas.map((m) => [m.lat, m.lng])} />}
      </MapContainer>
    </div>
  );
}
