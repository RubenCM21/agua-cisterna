"use client";
import { useState } from "react";
import { fecha, litros, soles } from "@/lib/formato";

interface Punto { dia: string; litros: number; pedidos: number; total: number }

/**
 * Litros entregados por día. Una sola serie → un solo tono, sin leyenda.
 * Barras finas con extremo redondeado anclado a la línea base, separación de 2px,
 * rejilla recesiva y tooltip por barra (zona táctil más alta que la barra).
 */
export function GraficoBarras({ datos }: { datos: Punto[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const W = 320, H = 170, IZQ = 36, ABAJO = 22, ARRIBA = 10;
  const max = Math.max(...datos.map((d) => d.litros), 1);
  const paso = niceStep(max);
  const tope = Math.ceil(max / paso) * paso;
  const ancho = (W - IZQ) / datos.length;
  const barra = Math.min(28, ancho - 2);
  const y = (v: number) => ARRIBA + (H - ARRIBA - ABAJO) * (1 - v / tope);
  const marcas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso);
  const sel = activo != null ? datos[activo] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Litros entregados por día" onMouseLeave={() => setActivo(null)}>
        {marcas.map((m) => (
          <g key={m}>
            <line x1={IZQ} x2={W} y1={y(m)} y2={y(m)} stroke="#e2e8f0" strokeWidth="1" strokeDasharray={m === 0 ? undefined : "3 4"} />
            <text x={IZQ - 6} y={y(m) + 4} textAnchor="end" fontSize="10" fill="#64748b" className="cifras">{m >= 1000 ? `${m / 1000}k` : m}</text>
          </g>
        ))}
        {datos.map((d, i) => {
          const x = IZQ + i * ancho + (ancho - barra) / 2;
          const alto = Math.max(2, y(0) - y(d.litros));
          const r = Math.min(4, barra / 2, alto);
          return (
            <g key={d.dia}>
              <path d={`M${x} ${y(0)} V${y(0) - alto + r} Q${x} ${y(0) - alto} ${x + r} ${y(0) - alto} H${x + barra - r} Q${x + barra} ${y(0) - alto} ${x + barra} ${y(0) - alto + r} V${y(0)} Z`}
                fill={activo === i ? "#105bd6" : "#2e90f9"} />
              <text x={x + barra / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="#64748b">{fecha(d.dia).replace(/^\w+\.?,?\s*/, "").slice(0, 6)}</text>
              <rect x={IZQ + i * ancho} y={ARRIBA} width={ancho} height={H - ARRIBA} fill="transparent"
                onMouseEnter={() => setActivo(i)} onClick={() => setActivo(activo === i ? null : i)}
                tabIndex={0} role="button" aria-label={`${fecha(d.dia)}: ${litros(d.litros)}, ${d.pedidos} pedidos, ${soles(d.total)}`}
                onFocus={() => setActivo(i)} onBlur={() => setActivo(null)} />
            </g>
          );
        })}
      </svg>
      {sel && activo != null && (
        <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl bg-oceano-950 px-3 py-2 text-xs text-white shadow-flotante"
          style={{ left: `${((IZQ + activo * ancho + ancho / 2) / W) * 100}%` }}>
          <p className="font-bold capitalize">{fecha(sel.dia)}</p>
          <p className="cifras">{litros(sel.litros)} · {sel.pedidos} ped. · {soles(sel.total)}</p>
        </div>
      )}
    </div>
  );
}

function niceStep(max: number) {
  const bruto = max / 4;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const n = bruto / pot;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pot;
}
