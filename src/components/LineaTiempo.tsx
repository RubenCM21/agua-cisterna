"use client";
import { CalendarCheck, PackageCheck, Receipt, Truck, type LucideIcon } from "lucide-react";
import type { Estado, Evento } from "@/lib/tipos";
import { fecha } from "@/lib/formato";

const FLUJO: { estado: Estado; texto: string; icono: LucideIcon }[] = [
  { estado: "por_validar", texto: "Pedido registrado y pago enviado", icono: Receipt },
  { estado: "confirmado", texto: "Pedido aceptado · fecha y hora asignadas", icono: CalendarCheck },
  { estado: "programado", texto: "Incluido en la ruta del camión", icono: Truck },
  { estado: "entregado", texto: "Agua entregada", icono: PackageCheck },
];

/** Muestra en qué paso va el pedido para que la familia sepa qué esperar. */
export function LineaTiempo({ actual, eventos }: { actual: Estado; eventos: Evento[] }) {
  const idx = FLUJO.findIndex((f) => f.estado === actual);
  return (
    <ol>
      {FLUJO.map((f, i) => {
        const hecho = i <= idx;
        const ev = [...eventos].reverse().find((e) => e.estado === f.estado);
        const Icono = f.icono;
        return (
          <li key={f.estado} className="relative flex gap-3.5 pb-5 last:pb-0">
            {i < FLUJO.length - 1 && (
              <span aria-hidden className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 rounded-full ${i < idx ? "bg-gradient-to-b from-oceano-500 to-cyan-500" : "bg-slate-200"}`} />
            )}
            <span aria-hidden className={`relative grid size-10 shrink-0 place-items-center rounded-2xl transition
              ${hecho ? "bg-gradient-to-br from-oceano-600 to-cyan-600 text-white shadow-boton" : "bg-slate-100 text-slate-400"}`}>
              <Icono className="size-5" strokeWidth={2.25} />
              {i === idx && actual !== "entregado" && <span className="absolute inset-0 animate-ping rounded-2xl bg-oceano-400/30" />}
            </span>
            <div className="pt-1.5">
              <p className={`text-[15px] font-bold leading-tight ${hecho ? "text-slate-900" : "text-slate-400"}`}>
                {f.texto}<span className="sr-only">{hecho ? " (completado)" : " (pendiente)"}</span>
              </p>
              {ev && <p className="mt-0.5 text-sm text-slate-500">{ev.detalle} · {fecha(ev.creado_en, true)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
