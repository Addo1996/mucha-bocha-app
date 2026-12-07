import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";

import { MarcoAplicacion, type ElementoMenu } from "@/componentes/MarcoAplicacion";

export const Route = createFileRoute("/admin")({ component: DisposicionAdmin });

// Menú del administrador. Las demás secciones se agregan aquí a medida que se construyen.
const ELEMENTOS: ElementoMenu[] = [
  { to: "/admin", etiqueta: "Panel", icono: LayoutDashboard, exacto: true, contador: 0 },
];

function DisposicionAdmin() {
  return (
    <MarcoAplicacion rol="admin" etiquetaRol="Administrador" elementos={ELEMENTOS}>
      <Outlet />
    </MarcoAplicacion>
  );
}
