import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Home } from "lucide-react";

import { MarcoAplicacion, type ElementoMenu } from "@/componentes/MarcoAplicacion";

export const Route = createFileRoute("/_cliente")({ component: DisposicionCliente });

// Menú del cliente. Las demás secciones se agregan aquí a medida que se construyen.
const ELEMENTOS: ElementoMenu[] = [
  { to: "/inicio", etiqueta: "Inicio", icono: Home, exacto: false, contador: 0 },
];

function DisposicionCliente() {
  return (
    <MarcoAplicacion rol="cliente" etiquetaRol="Cliente" elementos={ELEMENTOS} inferior={ELEMENTOS}>
      <Outlet />
    </MarcoAplicacion>
  );
}

