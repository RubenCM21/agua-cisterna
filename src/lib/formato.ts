import type { Estado, EstadoCilindro } from "./tipos";

export const soles = (n: number | string) =>
  "S/ " + Number(n).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const litros = (n: number) => Number(n).toLocaleString("es-PE") + " L";

export const fecha = (iso: string | null | undefined, conHora = false) => {
  if (!iso) return "—";
  const d = iso.length === 10 ? new Date(iso + "T12:00:00") : new Date(iso);
  return d.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    weekday: conHora ? undefined : "short",
    day: "2-digit",
    month: "short",
    ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

/** Fecha de hoy en Lima en formato YYYY-MM-DD */
export const hoyLima = (offsetDias = 0) => {
  const d = new Date(Date.now() + offsetDias * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "America/Lima" });
};

/** "10:00:00" -> "10:00" */
export const hora = (h: string | null | undefined) => (h ? h.slice(0, 5) : "");

/** Precio por litro con 4 decimales si hace falta (ej. S/ 0.04). */
export const solesLitro = (n: number | string) =>
  "S/ " + Number(n).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

export const ESTADOS: Record<Estado, { texto: string; ayuda: string; clase: string }> = {
  por_validar: { texto: "Verificando pago", ayuda: "El distribuidor está revisando tu pago.", clase: "bg-amber-100 text-amber-900" },
  confirmado: { texto: "Aceptado", ayuda: "Tu pago fue verificado y tu pedido tiene fecha y hora de atención.", clase: "bg-sky-100 text-sky-900" },
  programado: { texto: "En ruta", ayuda: "El camión ya tiene tu vivienda en su recorrido del día.", clase: "bg-indigo-100 text-indigo-900" },
  entregado: { texto: "Entregado", ayuda: "Tu agua fue entregada.", clase: "bg-emerald-100 text-emerald-900" },
  rechazado: { texto: "Rechazado", ayuda: "No pudimos verificar tu pago.", clase: "bg-red-100 text-red-900" },
  cancelado: { texto: "Cancelado", ayuda: "Cancelaste este pedido.", clase: "bg-slate-200 text-slate-700" },
};

export const CILINDRO: Record<EstadoCilindro, { texto: string; clase: string }> = {
  limpio: { texto: "Limpio", clase: "bg-emerald-100 text-emerald-900" },
  aceptable: { texto: "Aceptable", clase: "bg-amber-100 text-amber-900" },
  sucio: { texto: "Necesita limpieza", clase: "bg-red-100 text-red-900" },
};

export const METODO: Record<string, string> = { yape: "Yape", plin: "Plin", transferencia: "Transferencia" };
