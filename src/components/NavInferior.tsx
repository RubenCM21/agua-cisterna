"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, ClipboardList, Droplets, House, Plus, Route, Settings, type LucideIcon } from "lucide-react";

export interface ItemNav { href: string; texto: string; icono: LucideIcon; destacado?: boolean }

/** Barra inferior flotante, al alcance del pulgar. */
export function NavInferior({ items }: { items: ItemNav[] }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Menú principal" className="fixed inset-x-0 bottom-0 z-[1000] px-3 pb-[max(env(safe-area-inset-bottom),12px)]">
      <ul className="mx-auto grid max-w-md rounded-3xl bg-white/90 p-1.5 shadow-flotante ring-1 ring-slate-900/5 backdrop-blur-xl"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it) => {
          const activo = it.href === ruta;
          const Icono = it.icono;
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={activo ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[12px] font-bold transition
                  ${activo ? "bg-oceano-50 text-oceano-700" : "text-slate-500 hover:text-slate-800"}`}>
                {it.destacado && !activo ? (
                  <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-oceano-600 to-cyan-600 text-white shadow-boton">
                    <Icono aria-hidden className="size-5" strokeWidth={2.5} />
                  </span>
                ) : (
                  <Icono aria-hidden className="size-6" strokeWidth={activo ? 2.5 : 2} />
                )}
                {it.texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const NAV_POBLADOR: ItemNav[] = [
  { href: "/poblador", texto: "Mi pedido", icono: Droplets },
  { href: "/poblador/pedir", texto: "Pedir agua", icono: Plus, destacado: true },
  { href: "/poblador/perfil", texto: "Mi casa", icono: House },
];

export const NAV_DISTRIBUIDOR: ItemNav[] = [
  { href: "/distribuidor", texto: "Pedidos", icono: ClipboardList },
  { href: "/distribuidor/ruta", texto: "Ruta", icono: Route },
  { href: "/distribuidor/reportes", texto: "Reportes", icono: ChartColumn },
  { href: "/distribuidor/tarifas", texto: "Tarifas", icono: Settings },
];
