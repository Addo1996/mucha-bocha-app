import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
  Bell,
  CalendarCheck,
  CalendarPlus,
  Home,
  ShoppingBag,
  ShoppingCart,
  User,
  Wallet,
} from "lucide-react";

import { MarcoAplicacion, type ElementoMenu } from "@/componentes/MarcoAplicacion";
import { useDatos } from "@/contexto/DatosContexto";
import { calcularCarrito } from "@/servicios/tienda";

export const Route = createFileRoute("/_cliente")({ component: DisposicionCliente });

function DisposicionCliente() {
  const { datos, usuario } = useDatos();
  const id = usuario?.id ?? "";

  // Números que se muestran junto al menú: avisos sin leer, productos en el carrito y pagos por hacer.
  const sinLeer = datos.notificaciones.filter((n) => n.usuarioId === id && !n.leida).length;
  const enCarrito = calcularCarrito(datos, id).unidades;
  const porPagar = datos.pagos.filter(
    (p) => p.usuarioId === id && p.estado === "pendiente" && p.metodo === null,
  ).length;

  const inicio: ElementoMenu = { to: "/inicio", etiqueta: "Inicio", icono: Home, exacto: false, contador: 0 };
  const reservar: ElementoMenu = { to: "/reservar", etiqueta: "Reservar", icono: CalendarPlus, exacto: false, contador: 0 };
  const tienda: ElementoMenu = { to: "/tienda", etiqueta: "Tienda", icono: ShoppingBag, exacto: false, contador: 0 };
  const pagos: ElementoMenu = { to: "/pagos", etiqueta: "Pagos", icono: Wallet, exacto: false, contador: porPagar };
  const perfil: ElementoMenu = { to: "/perfil", etiqueta: "Perfil", icono: User, exacto: false, contador: 0 };

  const lateral: ElementoMenu[] = [
    inicio,
    { ...reservar, etiqueta: "Reservar cancha" },
    { to: "/reservas", etiqueta: "Mis reservas", icono: CalendarCheck, exacto: false, contador: 0 },
    tienda,
    { to: "/carrito", etiqueta: "Carrito", icono: ShoppingCart, exacto: false, contador: enCarrito },
    pagos,
    { to: "/notificaciones", etiqueta: "Notificaciones", icono: Bell, exacto: false, contador: sinLeer },
    perfil,
  ];

  const claseAccion =
    "relative grid size-9 place-items-center rounded-md text-sidebar-foreground transition-colors hover:bg-sidebar-accent";
  const claseNumero =
    "absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-sidebar-primary px-1 text-[10px] font-bold leading-4 text-sidebar-primary-foreground";

  return (
    <MarcoAplicacion
      rol="cliente"
      etiquetaRol="Cliente"
      elementos={lateral}
      inferior={[inicio, reservar, tienda, pagos, perfil]}
      accionesSuperiores={
        <>
          <Link to="/notificaciones" className={claseAccion} aria-label="Notificaciones">
            <Bell className="size-5" />
            {sinLeer > 0 ? <span className={claseNumero}>{sinLeer}</span> : null}
          </Link>
          <Link to="/carrito" className={claseAccion} aria-label="Carrito">
            <ShoppingCart className="size-5" />
            {enCarrito > 0 ? <span className={claseNumero}>{enCarrito}</span> : null}
          </Link>
        </>
      }
    >
      <Outlet />
    </MarcoAplicacion>
  );
}
