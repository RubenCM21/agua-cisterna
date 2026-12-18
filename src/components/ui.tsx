"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import {
  Ban, ChevronLeft, CircleAlert, CircleCheck, Hourglass, Info, PackageCheck, Truck, CalendarCheck, type LucideIcon,
} from "lucide-react";
import type { Estado } from "@/lib/tipos";
import { ESTADOS } from "@/lib/formato";

type Variante = "primario" | "secundario" | "peligro" | "exito" | "fantasma" | "suave";
const VARIANTES: Record<Variante, string> = {
  primario: "bg-gradient-to-br from-oceano-600 to-oceano-800 text-white shadow-boton hover:brightness-110",
  secundario: "bg-white text-oceano-800 ring-1 ring-inset ring-oceano-200 hover:bg-oceano-50",
  peligro: "bg-white text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50",
  exito: "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-[0_8px_20px_-8px_rgb(5_150_105/0.6)] hover:brightness-110",
  fantasma: "text-oceano-700 hover:bg-oceano-50",
  suave: "bg-oceano-50 text-oceano-800 hover:bg-oceano-100",
};
const BASE_BOTON = `inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-bold
  transition duration-150 active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-oceano-400
  disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:active:scale-100`;

export function Boton({
  variante = "primario", cargando, children, className = "", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; cargando?: boolean }) {
  return (
    <button {...props} disabled={props.disabled || cargando} className={`${BASE_BOTON} ${VARIANTES[variante]} ${className}`}>
      {cargando ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function BotonLink({ href, variante = "primario", children, className = "" }:
  { href: string; variante?: Variante; children: ReactNode; className?: string }) {
  return <Link href={href} className={`${BASE_BOTON} ${VARIANTES[variante]} ${className}`}>{children}</Link>;
}

export function Spinner() {
  return <span aria-hidden className="size-5 animate-spin rounded-full border-[2.5px] border-current border-t-transparent" />;
}

export function Campo({ etiqueta, ayuda, error, id, icono: Icono, ...props }:
  InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ayuda?: string; error?: string; id: string; icono?: LucideIcon }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700">{etiqueta}</label>
      <div className="relative">
        {Icono && <Icono aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />}
        <input
          id={id}
          {...props}
          aria-invalid={!!error}
          aria-describedby={ayuda || error ? `${id}-ayuda` : undefined}
          className={`min-h-13 w-full rounded-2xl border border-slate-200 bg-white text-lg font-medium text-slate-900 shadow-[inset_0_1px_2px_rgb(15_39_82/0.05)]
            placeholder:font-normal placeholder:text-slate-400 transition focus:border-oceano-500 focus:outline-none focus:ring-4 focus:ring-oceano-100
            aria-invalid:border-red-400 aria-invalid:ring-red-100 ${Icono ? "pl-12 pr-4" : "px-4"}`}
        />
      </div>
      {(ayuda || error) && (
        <p id={`${id}-ayuda`} className={`text-sm ${error ? "flex items-center gap-1 font-semibold text-red-700" : "text-slate-500"}`}>
          {error && <CircleAlert aria-hidden className="size-4 shrink-0" />}{error || ayuda}
        </p>
      )}
    </div>
  );
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  const fondo = /(^|\s)bg-/.test(className) ? "" : "bg-white";
  return <section className={`animate-aparecer rounded-3xl p-5 shadow-tarjeta ring-1 ring-slate-900/[0.04] ${fondo} ${className}`}>{children}</section>;
}

export const ICONO_ESTADO: Record<Estado, LucideIcon> = {
  por_validar: Hourglass,
  confirmado: CalendarCheck,
  programado: Truck,
  entregado: PackageCheck,
  rechazado: Ban,
  cancelado: Ban,
};

export function Insignia({ estado }: { estado: Estado }) {
  const Icono = ICONO_ESTADO[estado];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-2 pr-3 text-xs font-bold ring-1 ring-inset ${ESTADOS[estado].clase}`}>
      <Icono aria-hidden className="size-3.5" strokeWidth={2.5} />
      {ESTADOS[estado].texto}
    </span>
  );
}

export function Aviso({ tipo = "error", children }: { tipo?: "error" | "exito" | "info"; children: ReactNode }) {
  const c = {
    error: { cls: "bg-red-50 text-red-900 ring-red-200", Icono: CircleAlert, ico: "text-red-600" },
    exito: { cls: "bg-emerald-50 text-emerald-900 ring-emerald-200", Icono: CircleCheck, ico: "text-emerald-600" },
    info: { cls: "bg-oceano-50 text-oceano-950 ring-oceano-200", Icono: Info, ico: "text-oceano-600" },
  }[tipo];
  return (
    <div role={tipo === "error" ? "alert" : "status"} className={`flex animate-aparecer gap-3 rounded-2xl p-4 text-[15px] leading-snug ring-1 ${c.cls}`}>
      <c.Icono aria-hidden className={`mt-0.5 size-5 shrink-0 ${c.ico}`} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Esqueleto de carga: anticipa la forma del contenido en vez de un simple spinner. */
export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div role="status" aria-label={texto} className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="animate-pulse rounded-3xl bg-white p-5 shadow-tarjeta" style={{ animationDelay: `${i * 120}ms` }}>
          <div className="mb-3 h-4 w-1/3 rounded-full bg-slate-200" />
          <div className="mb-2 h-6 w-2/3 rounded-full bg-slate-200" />
          <div className="h-4 w-1/2 rounded-full bg-slate-100" />
        </div>
      ))}
      <span className="sr-only">{texto}</span>
    </div>
  );
}

export function Vacio({ titulo, texto, icono: Icono = Info, children }: { titulo: string; texto?: string; icono?: LucideIcon; children?: ReactNode }) {
  return (
    <div className="animate-aparecer space-y-2 rounded-3xl border-2 border-dashed border-slate-200 bg-white/60 px-6 py-8 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-oceano-50 text-oceano-600"><Icono aria-hidden className="size-6" /></span>
      <p className="text-base font-bold text-slate-800">{titulo}</p>
      {texto && <p className="text-sm text-slate-500">{texto}</p>}
      {children}
    </div>
  );
}

/** Ola decorativa que une la cabecera con el fondo. */
function Ola() {
  return (
    <svg aria-hidden viewBox="0 0 1440 48" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-5 w-full text-fondo">
      <path fill="currentColor" d="M0 32c120-16 240-24 360-16s240 32 360 32 240-24 360-32 240 0 360 16v16H0Z" />
    </svg>
  );
}

export function Encabezado({ titulo, subtitulo, atras, accion, children }:
  { titulo: string; subtitulo?: string; atras?: string; accion?: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-oceano-950 via-oceano-800 to-cyan-700 pb-7 text-white">
      <span aria-hidden className="absolute -right-10 -top-16 size-48 rounded-full bg-white/[0.07]" />
      <span aria-hidden className="absolute right-20 top-10 size-14 rounded-full bg-white/[0.06]" />
      <span aria-hidden className="absolute -left-8 bottom-2 size-24 rounded-full bg-cyan-300/10" />
      <div className="relative mx-auto max-w-md px-5 pt-[max(env(safe-area-inset-top),14px)]">
        <div className="flex min-h-14 items-center gap-2">
          {atras && (
            <Link href={atras} aria-label="Volver" className="-ml-2 grid size-11 place-items-center rounded-full transition hover:bg-white/10">
              <ChevronLeft aria-hidden className="size-6" />
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[22px] font-extrabold tracking-tight">{titulo}</h1>
            {subtitulo && <p className="truncate text-sm font-medium text-oceano-100/90">{subtitulo}</p>}
          </div>
          {accion}
        </div>
        {children && <div className="pt-3">{children}</div>}
      </div>
      <Ola />
    </header>
  );
}

export function Contenido({ children, conNav }: { children: ReactNode; conNav?: boolean }) {
  return <main className={`mx-auto w-full max-w-md flex-1 space-y-4 px-4 pt-2 ${conNav ? "pb-32" : "pb-10"}`}>{children}</main>;
}

export function Fila({ k, v, fuerte }: { k: string; v: ReactNode; fuerte?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 py-1.5 ${fuerte ? "text-lg font-extrabold" : "text-[15px]"}`}>
      <span className={fuerte ? "text-slate-900" : "text-slate-500"}>{k}</span>
      <span className="cifras text-right font-semibold text-slate-900">{v}</span>
    </div>
  );
}

export function Titulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-1 pt-3">
      <h2 className="text-base font-extrabold tracking-tight text-slate-900">{children}</h2>
      {accion}
    </div>
  );
}

const TONOS_AVATAR = ["bg-oceano-100 text-oceano-800", "bg-cyan-100 text-cyan-800", "bg-indigo-100 text-indigo-800", "bg-teal-100 text-teal-800", "bg-sky-100 text-sky-800"];
export function Avatar({ nombre, tamano = "md" }: { nombre: string; tamano?: "md" | "lg" }) {
  const ini = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const tono = TONOS_AVATAR[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % TONOS_AVATAR.length];
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-2xl font-extrabold ${tono} ${tamano === "lg" ? "size-14 text-lg" : "size-11 text-sm"}`}>
      {ini}
    </span>
  );
}

/** Chip seleccionable (fechas, horas, filtros). */
export function Chip({ activo, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { activo: boolean }) {
  return (
    <button type="button" aria-pressed={activo} {...props}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-95
        ${activo ? "bg-oceano-700 text-white shadow-boton" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:ring-oceano-300"} ${className}`}>
      {children}
    </button>
  );
}
