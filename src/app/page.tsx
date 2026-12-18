"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Droplets, Route, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { BotonLink } from "@/components/ui";
import { Marca } from "@/components/Logo";
import { Ilustracion } from "@/components/Ilustracion";
import { inicioDe, leerSesion } from "@/lib/sesion";

const PASOS = [
  { icono: Droplets, titulo: "Pide los litros que necesitas", texto: "Solo agua, o agua + limpieza de tu cilindro." },
  { icono: Wallet, titulo: "Paga por Yape o Plin", texto: "Registra el número de operación. Te avisamos si fue aceptado." },
  { icono: CalendarClock, titulo: "Recibe en tu casa", texto: "En la fecha y hora asignadas, con una ruta ordenada por cercanía." },
];

const DEMO = [
  { rol: "Distribuidor", tel: "999000000" },
  { rol: "Poblador", tel: "933333333" },
];

export default function Inicio() {
  const router = useRouter();
  useEffect(() => {
    const s = leerSesion();
    if (s) router.replace(inicioDe(s.usuario.rol));
  }, [router]);

  return (
    <div className="flex min-h-dvh flex-col">
      <section className="relative overflow-hidden bg-gradient-to-br from-oceano-950 via-oceano-800 to-cyan-700 text-white">
        <span aria-hidden className="absolute -right-16 -top-20 size-64 rounded-full bg-white/[0.06]" />
        <span aria-hidden className="absolute -left-10 top-40 size-32 rounded-full bg-cyan-300/10" />
        <div className="relative mx-auto max-w-md px-6 pt-[max(env(safe-area-inset-top),24px)]">
          <Marca claro />
          <h1 className="mt-7 text-[34px] font-extrabold leading-[1.08] tracking-tight">
            Agua potable a tu puerta, <span className="text-cyan-300">sin colas ni sorpresas.</span>
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-oceano-100">
            Pide, paga por adelantado y recibe el camión cisterna en la fecha y hora que te asignan.
          </p>
          <Ilustracion className="-mx-6 mt-4 mb-6 w-[calc(100%+3rem)] sm:[mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]" />
        </div>
      </section>

      <main className="relative z-10 mx-auto -mt-6 w-full max-w-md flex-1 rounded-t-[2rem] bg-fondo px-5 pb-10 pt-6">
        <ol className="space-y-3">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="flex animate-aparecer items-center gap-4 rounded-3xl bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/[0.04]"
              style={{ animationDelay: `${i * 80}ms` }}>
              <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-oceano-50 to-cyan-50 text-oceano-700 ring-1 ring-oceano-100">
                <p.icono aria-hidden className="size-6" />
                <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-oceano-700 text-[11px] font-extrabold text-white">{i + 1}</span>
              </span>
              <div>
                <p className="font-bold text-slate-900">{p.titulo}</p>
                <p className="text-sm leading-snug text-slate-500">{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 space-y-3">
          <BotonLink href="/registro">Crear mi cuenta</BotonLink>
          <BotonLink href="/ingresar" variante="secundario">Ya tengo cuenta · Ingresar</BotonLink>
        </div>

        <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-xs font-semibold text-slate-500">
          {[
            { I: ShieldCheck, t: "Pago verificado", c: "text-emerald-600" },
            { I: Route, t: "Ruta por cercanía", c: "text-oceano-600" },
            { I: Smartphone, t: "Desde tu celular", c: "text-cyan-600" },
          ].map(({ I, t, c }) => (
            <li key={t} className="flex flex-col items-center gap-1.5">
              <span className="grid size-9 place-items-center rounded-xl bg-white shadow-tarjeta"><I aria-hidden className={`size-[18px] ${c}`} /></span>{t}
            </li>
          ))}
        </ul>

        <details className="group mt-6 rounded-3xl bg-white p-4 text-sm shadow-tarjeta ring-1 ring-slate-900/[0.04]">
          <summary className="flex cursor-pointer list-none items-center justify-between font-bold text-slate-800">
            Cuentas de prueba (prototipo)
            <span className="rounded-full bg-oceano-50 px-2.5 py-0.5 text-xs text-oceano-700 group-open:hidden">Ver</span>
          </summary>
          <ul className="mt-3 divide-y divide-slate-100">
            {DEMO.map((d) => (
              <li key={d.tel} className="flex items-center justify-between py-2">
                <span className="text-slate-500">{d.rol}</span>
                <span className="cifras font-bold text-slate-900">{d.tel} · clave 1234</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-slate-500">Otros pobladores: 911111111, 922222222, 944444444, 955555555 (clave 1234)</p>
        </details>
      </main>
    </div>
  );
}
