
import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  LayoutDashboard,
  CalendarCheck,
  Clock,
  Package,
  Boxes,
  Wallet,
  BarChart3,
  ClipboardList,
  Users,
} from "lucide-react";

import { MarcoAplicacion, type ElementoMenu } from "@/componentes/MarcoAplicacion";
import { useDatos } from "@/contexto/DatosContexto";
import { calcularEstadisticas } from "@/servicios/reportes";

export const Route = createFileRoute("/admin")({ component: DisposicionAdmin });

// Menú del administrador con acceso a todos los módulos de gestión.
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
    {
      to: "/admin/reservas",
      etiqueta: "Reservas",
      icono: CalendarCheck,
      exacto: false,
      contador: 0,
    },
    {
      to: "/admin/horarios",
      etiqueta: "Horarios",
      icono: Clock,
      exacto: false,
      contador: 0,
    },
    {
      to: "/admin/productos",
      etiqueta: "Productos",
      icono: Package,
      exacto: false,
      contador: 0,
    },
    {
      to: "/admin/inventario",
      etiqueta: "Inventario",
      icono: Boxes,
      exacto: false,
      contador: calcularEstadisticas(datos).productosStockBajo,
    },
    {
      to: "/admin/pagos",
      etiqueta: "Pagos",
      icono: Wallet,
      exacto: false,
      contador: calcularEstadisticas(datos).pagosPorRevisar,
    },
    {
      to: "/admin/reportes",
      etiqueta: "Reportes",
      icono: BarChart3,
      exacto: false,
      contador: 0,
    },
    {
      to: "/admin/usuarios",
      etiqueta: "Usuarios",
      icono: Users,
      exacto: false,
      contador: 0,
    },
    // Permite consultar las actividades realizadas en el sistema.
    {
      to: "/admin/auditoria",
      etiqueta: "Auditoría",
      icono: ClipboardList,
      exacto: false,
      contador: 0,
    },
  ];

  return (
    <MarcoAplicacion
      rol="admin"
      etiquetaRol="Administrador"
      elementos={elementos}
    >
      <Outlet />
    </MarcoAplicacion>
  );
}
