
import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  LayoutDashboard,
  CalendarDays,
  Clock,
  Package,
  Warehouse,
  CreditCard,
} from "lucide-react";

import {
  MarcoAplicacion,
  type ElementoMenu,
} from "@/componentes/MarcoAplicacion";

export const Route = createFileRoute("/operador")({
  component: DisposicionOperador,
});

// Menú de navegación del operador.
function DisposicionOperador() {
  const elementos: ElementoMenu[] = [
    {
      to: "/operador",
      etiqueta: "Panel",
      icono: LayoutDashboard,
      exacto: true,
      contador: 0,
    },
    {
      to: "/operador/reservas",
      etiqueta: "Reservas",
      icono: CalendarDays,
      exacto: false,
      contador: 0,
    },
    {
      to: "/operador/horarios",
      etiqueta: "Horarios",
      icono: Clock,
      exacto: false,
      contador: 0,
    },
    {
      to: "/operador/productos",
      etiqueta: "Productos",
      icono: Package,
      exacto: false,
      contador: 0,
    },
    {
      to: "/operador/inventario",
      etiqueta: "Inventario",
      icono: Warehouse,
      exacto: false,
      contador: 0,
    },
    {
      to: "/operador/pagos",
      etiqueta: "Pagos",
      icono: CreditCard,
      exacto: false,
      contador: 0,
    },
  ];

  return (
    <MarcoAplicacion
      rol="operador"
      etiquetaRol="Operador"
      elementos={elementos}
    >
      <Outlet />
    </MarcoAplicacion>
  );
}
