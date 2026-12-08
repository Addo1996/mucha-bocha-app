import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  BarChart3,
  Boxes,
  CalendarCheck,
  Clock,
  LayoutDashboard,
  Package,
  Wallet,
} from "lucide-react";

import { MarcoAplicacion, type ElementoMenu } from "@/componentes/MarcoAplicacion";
import { useDatos } from "@/contexto/DatosContexto";
import { calcularEstadisticas } from "@/servicios/reportes";

export const Route = createFileRoute("/admin")({ component: DisposicionAdmin });

function DisposicionAdmin() {
  const { datos } = useDatos();
  const estadisticas = calcularEstadisticas(datos);

  // Los números del menú avisan de lo que el administrador tiene pendiente.
  const elementos: ElementoMenu[] = [
    { to: "/admin", etiqueta: "Panel", icono: LayoutDashboard, exacto: true, contador: 0 },
    { to: "/admin/reservas", etiqueta: "Reservas", icono: CalendarCheck, exacto: false, contador: estadisticas.reservasPendientes },
    { to: "/admin/horarios", etiqueta: "Horarios", icono: Clock, exacto: false, contador: 0 },
    { to: "/admin/productos", etiqueta: "Productos", icono: Package, exacto: false, contador: 0 },
    { to: "/admin/inventario", etiqueta: "Inventario", icono: Boxes, exacto: false, contador: estadisticas.productosStockBajo },
    { to: "/admin/pagos", etiqueta: "Pagos", icono: Wallet, exacto: false, contador: estadisticas.pagosPorRevisar },
    { to: "/admin/reportes", etiqueta: "Reportes", icono: BarChart3, exacto: false, contador: 0 },
  ];

  return (
    <MarcoAplicacion rol="admin" etiquetaRol="Administrador" elementos={elementos}>
      <Outlet />
    </MarcoAplicacion>
  );
}
