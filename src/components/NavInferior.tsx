"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface ItemNav { href: string; texto: string; icono: string; contador?: number }

export function NavInferior({ items }: { items: ItemNav[] }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Menú principal" className="fixed inset-x-0 bottom-0 z-[1000] border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it) => {
          const activo = it.href === ruta;
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={activo ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium
                  ${activo ? "text-sky-700" : "text-slate-500 hover:text-slate-800"}`}>
                {activo && <span className="absolute inset-x-6 top-0 h-1 rounded-b bg-sky-700" />}
                <span aria-hidden className="text-2xl leading-none">{it.icono}</span>
                {it.texto}
                {!!it.contador && (
                  <span className="absolute right-[22%] top-1.5 min-w-5 rounded-full bg-red-600 px-1.5 text-xs font-bold leading-5 text-white">
                    {it.contador}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const NAV_DISTRIBUIDOR: ItemNav[] = [
  { href: "/distribuidor", texto: "Pedidos", icono: "📋" },
  { href: "/distribuidor/ruta", texto: "Ruta", icono: "🚚" },
  { href: "/distribuidor/reportes", texto: "Reportes", icono: "📊" },
  { href: "/distribuidor/tarifas", texto: "Tarifas", icono: "⚙️" },
];
