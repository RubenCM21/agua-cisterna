"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BotonLink } from "@/components/ui";
import { inicioDe, leerSesion } from "@/lib/sesion";

const PASOS = [
  { icono: "💧", titulo: "Pide los litros que necesitas", texto: "Solo agua, o agua + limpieza de tu cilindro." },
  { icono: "📲", titulo: "Paga por Yape o Plin", texto: "Registra el número de operación. Te avisamos si fue aceptado." },
  { icono: "🚚", titulo: "Recibe en tu casa", texto: "En la fecha y hora asignadas, con una ruta ordenada por cercanía." },
];

export default function Inicio() {
  const router = useRouter();
  useEffect(() => {
    const s = leerSesion();
    if (s) router.replace(inicioDe(s.usuario.rol));
  }, [router]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col p-5">
      <div className="mt-6 space-y-2 text-center">
        <div aria-hidden className="text-6xl">💧</div>
        <h1 className="text-4xl font-extrabold text-sky-800">AguaYa</h1>
        <p className="text-lg text-slate-700">Agua potable por camión cisterna, sin colas ni sorpresas.</p>
      </div>

      <ol className="my-8 space-y-3">
        {PASOS.map((p, i) => (
          <li key={p.titulo} className="flex items-start gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-sky-100 text-2xl">{p.icono}</span>
            <div>
              <p className="font-semibold text-slate-900">{i + 1}. {p.titulo}</p>
              <p className="text-slate-600">{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-auto space-y-3">
        <BotonLink href="/registro">Crear mi cuenta</BotonLink>
        <BotonLink href="/ingresar" variante="secundario">Ya tengo cuenta · Ingresar</BotonLink>
      </div>

      <details className="mt-6 rounded-xl bg-white p-4 text-sm text-slate-700 ring-1 ring-slate-200">
        <summary className="cursor-pointer font-semibold">Cuentas de prueba (prototipo)</summary>
        <ul className="mt-2 space-y-1">
          <li><b>Distribuidor:</b> 999000000 · clave 1234</li>
          <li><b>Poblador:</b> 933333333 · clave 1234</li>
          <li>Otros pobladores: 911111111, 922222222, 944444444, 955555555 (clave 1234)</li>
        </ul>
      </details>
    </main>
  );
}
