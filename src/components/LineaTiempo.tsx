"use client";
import type { Estado, Evento } from "@/lib/tipos";
import { fecha } from "@/lib/formato";

const FLUJO: { estado: Estado; texto: string }[] = [
  { estado: "por_validar", texto: "Pedido registrado y pago enviado" },
  { estado: "confirmado", texto: "Pedido aceptado · fecha y hora asignadas" },
  { estado: "programado", texto: "Incluido en la ruta del camión" },
  { estado: "entregado", texto: "Agua entregada" },
];

/** Muestra en qué paso va el pedido para que la familia sepa qué esperar. */
export function LineaTiempo({ actual, eventos }: { actual: Estado; eventos: Evento[] }) {
  const idx = FLUJO.findIndex((f) => f.estado === actual);
  return (
    <ol className="space-y-0">
      {FLUJO.map((f, i) => {
        const hecho = i <= idx;
        const ev = [...eventos].reverse().find((e) => e.estado === f.estado);
        return (
          <li key={f.estado} className="relative flex gap-3 pb-4 last:pb-0">
            {i < FLUJO.length - 1 && (
              <span aria-hidden className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${i < idx ? "bg-sky-600" : "bg-slate-200"}`} />
            )}
            <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold
              ${hecho ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-500"} ${i === idx ? "ring-4 ring-sky-100" : ""}`}>
              {hecho ? "✓" : i + 1}
            </span>
            <div className="pt-1">
              <p className={`font-semibold ${hecho ? "text-slate-900" : "text-slate-500"}`}>
                {f.texto}<span className="sr-only">{hecho ? " (completado)" : " (pendiente)"}</span>
              </p>
              {ev && <p className="text-sm text-slate-600">{ev.detalle} · {fecha(ev.creado_en, true)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
