import { SoloNavegador } from "@/components/SoloNavegador";
import { NavInferior, NAV_POBLADOR } from "@/components/NavInferior";

export default function LayoutPoblador({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SoloNavegador>{children}</SoloNavegador>
      <NavInferior items={NAV_POBLADOR} />
    </>
  );
}
