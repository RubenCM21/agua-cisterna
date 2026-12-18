"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import type { Estado } from "@/lib/tipos";
import { ESTADOS } from "@/lib/formato";

type Variante = "primario" | "secundario" | "peligro" | "exito" | "fantasma";
const VARIANTES: Record<Variante, string> = {
  primario: "bg-sky-700 text-white hover:bg-sky-800 active:bg-sky-900",
  secundario: "bg-white text-sky-800 ring-2 ring-sky-700 hover:bg-sky-50",
  peligro: "bg-white text-red-700 ring-2 ring-red-600 hover:bg-red-50",
  exito: "bg-emerald-600 text-white hover:bg-emerald-700",
  fantasma: "text-sky-800 underline-offset-4 hover:underline",
};

export function Boton({
  variante = "primario", cargando, children, className = "", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; cargando?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || cargando}
      className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition
        focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky-500
        disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTES[variante]} ${className}`}
    >
      {cargando ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function BotonLink({ href, variante = "primario", children, className = "" }:
  { href: string; variante?: Variante; children: ReactNode; className?: string }) {
  return (
    <Link href={href}
      className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition
        focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${VARIANTES[variante]} ${className}`}>
      {children}
    </Link>
  );
}

export function Spinner() {
  return <span aria-hidden className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export function Campo({ etiqueta, ayuda, error, id, ...props }:
  InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ayuda?: string; error?: string; id: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-base font-medium text-slate-800">{etiqueta}</label>
      <input
        id={id}
        {...props}
        aria-invalid={!!error}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        className="min-h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg text-slate-900 placeholder:text-slate-400
          focus:border-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-100 aria-invalid:border-red-500"
      />
      {ayuda && !error && <p id={`${id}-ayuda`} className="text-sm text-slate-600">{ayuda}</p>}
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  const fondo = /(^|\s)bg-/.test(className) ? "" : "bg-white";
  const borde = /(^|\s)ring-/.test(className) ? "" : "ring-slate-200";
  return <section className={`rounded-2xl p-4 shadow-sm ring-1 ${fondo} ${borde} ${className}`}>{children}</section>;
}

export function Insignia({ estado }: { estado: Estado }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${ESTADOS[estado].clase}`}>
      {ESTADOS[estado].texto}
    </span>
  );
}

export function Aviso({ tipo = "error", children }: { tipo?: "error" | "exito" | "info"; children: ReactNode }) {
  const c = { error: "bg-red-50 text-red-800 ring-red-200", exito: "bg-emerald-50 text-emerald-800 ring-emerald-200", info: "bg-sky-50 text-sky-900 ring-sky-200" }[tipo];
  return <div role={tipo === "error" ? "alert" : "status"} className={`rounded-xl p-3 text-base ring-1 ${c}`}>{children}</div>;
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-slate-600" role="status">
      <Spinner /> {texto}
    </div>
  );
}

export function Vacio({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <div className="space-y-2 rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center">
      <p className="text-lg font-semibold text-slate-800">{titulo}</p>
      {texto && <p className="text-slate-600">{texto}</p>}
      {children}
    </div>
  );
}

export function Encabezado({ titulo, subtitulo, atras, accion }:
  { titulo: string; subtitulo?: string; atras?: string; accion?: ReactNode }) {
  return (
    <header className="sticky top-0 z-[1000] bg-sky-700 text-white shadow">
      <div className="mx-auto flex min-h-16 max-w-md items-center gap-2 px-4 py-2">
        {atras && (
          <Link href={atras} aria-label="Volver" className="-ml-2 grid size-11 place-items-center rounded-full text-2xl hover:bg-sky-600">←</Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{titulo}</h1>
          {subtitulo && <p className="truncate text-sm text-sky-100">{subtitulo}</p>}
        </div>
        {accion}
      </div>
    </header>
  );
}

export function Contenido({ children, conNav }: { children: ReactNode; conNav?: boolean }) {
  return <main className={`mx-auto w-full max-w-md flex-1 space-y-4 p-4 ${conNav ? "pb-28" : "pb-8"}`}>{children}</main>;
}

export function Fila({ k, v, fuerte }: { k: string; v: ReactNode; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 py-1 ${fuerte ? "text-lg font-bold" : ""}`}>
      <span className="text-slate-600">{k}</span>
      <span className="text-right text-slate-900">{v}</span>
    </div>
  );
}
