import { SoloNavegador } from "@/components/SoloNavegador";
import { NavInferior, NAV_DISTRIBUIDOR } from "@/components/NavInferior";

export default function LayoutDistribuidor({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SoloNavegador>{children}</SoloNavegador>
      <NavInferior items={NAV_DISTRIBUIDOR} />
    </>
  );
}
