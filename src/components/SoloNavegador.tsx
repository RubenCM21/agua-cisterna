"use client";
import { Suspense, use, type ReactNode } from "react";
import { browser } from "react-dom";
import { Cargando } from "./ui";

function Interno({ children }: { children: ReactNode }) {
  use(browser("La sesión y la fecha de Lima se leen en el celular del usuario."));
  return <>{children}</>;
}

/** Las pantallas con sesión dependen de localStorage y de la hora actual: se dibujan solo en el navegador. */
export function SoloNavegador({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Cargando />}>
      <Interno>{children}</Interno>
    </Suspense>
  );
}
