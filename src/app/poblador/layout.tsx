import { SoloNavegador } from "@/components/SoloNavegador";
import { NavInferior } from "@/components/NavInferior";

export default function LayoutPoblador({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SoloNavegador>{children}</SoloNavegador>
      <NavInferior items={[
        { href: "/poblador", texto: "Mi pedido", icono: "💧" },
        { href: "/poblador/pedir", texto: "Pedir agua", icono: "➕" },
        { href: "/poblador/perfil", texto: "Mi casa", icono: "🏠" },
      ]} />
    </>
  );
}
