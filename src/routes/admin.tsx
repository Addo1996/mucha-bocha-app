import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";

import { MarcoAplicacion, type ElementoMenu } from "@/componentes/MarcoAplicacion";
import { useDatos } from "@/contexto/DatosContexto";
import { calcularEstadisticas } from "@/servicios/reportes";

export const Route = createFileRoute("/admin")({ component: DisposicionAdmin });

// Menú del administrador. Las demás secciones se agregan aquí a medida que se construyen.
function DisposicionAdmin() {
  const { datos } = useDatos();
  const elementos: ElementoMenu[] = [
    {
      to: "/admin",
      etiqueta: "Panel",
      icono: LayoutDashboard,
      exacto: true,
      // Avisa de los pagos que esperan revisión.
      contador: calcularEstadisticas(datos).pagosPorRevisar,
    },
  ];

  return (
    <MarcoAplicacion rol="admin" etiquetaRol="Administrador" elementos={elementos}>
      <Outlet />
    </MarcoAplicacion>
  );
}
