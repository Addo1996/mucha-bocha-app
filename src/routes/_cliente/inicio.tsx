import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CalendarPlus, ChevronRight, History, ShoppingBag, User, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EstadoVacio } from "@/componentes/Bloques";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { IMAGENES } from "@/datos/imagenes";
import { cabecera } from "@/lib/cabecera";
import { claveFecha, formatearFecha, formatearMoneda, rangoHora } from "@/lib/formato";

export const Route = createFileRoute("/_cliente/inicio")({
  head: () => cabecera("Inicio", "Tu panel principal de ReservaGol.", true, IMAGENES.hero),
  component: PantallaInicio,
});

// Panel principal del cliente: bienvenida, próximas reservas y accesos rápidos.
function PantallaInicio() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const hoy = claveFecha(new Date());
  const moneda = datos.configuracion.moneda;

  const mias = datos.reservas.filter((r) => r.usuarioId === usuario.id);
  const proximas = mias
    .filter((r) => r.fecha >= hoy && (r.estado === "pendiente" || r.estado === "confirmada"))
    .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
  const sinLeer = datos.notificaciones.filter((n) => n.usuarioId === usuario.id && !n.leida).length;
  const porPagar = datos.pagos.filter(
    (p) => p.usuarioId === usuario.id && p.estado === "pendiente" && p.metodo === null,
  );

  const accesos = [
    { to: "/tienda", titulo: "Tienda", detalle: `${datos.productos.filter((p) => p.stock > 0).length} productos disponibles`, icono: ShoppingBag },
    { to: "/reservas", titulo: "Historial de reservas", detalle: `${mias.length} reservas registradas`, icono: History },
    { to: "/notificaciones", titulo: "Notificaciones", detalle: sinLeer > 0 ? `${sinLeer} sin leer` : "Estás al día", icono: Bell },
    { to: "/perfil", titulo: "Mi perfil", detalle: usuario.correo, icono: User },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Bienvenida con la imagen principal */}
      <section className="relative overflow-hidden rounded-3xl bg-sidebar">
        <img src={IMAGENES.hero} alt="Cancha de fútbol iluminada" className="absolute inset-0 size-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-linear-to-r from-sidebar via-sidebar/70 to-transparent" />
        <div className="relative max-w-xl px-6 py-10 sm:px-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Bienvenido</p>
          <h1 className="mt-1 text-4xl font-extrabold uppercase leading-none text-sidebar-foreground sm:text-6xl">
            ¡Hola, {usuario.nombre.split(" ")[0]}!
          </h1>
          <p className="mt-3 text-sidebar-foreground/80">
            ¿Listo para el próximo partido? Elige cancha, fecha y hora en menos de un minuto.
          </p>
          <Button asChild size="lg" className="mt-6 h-12 px-6 text-base font-bold shadow-glow">
            <Link to="/reservar">
              <CalendarPlus /> Reservar cancha
            </Link>
          </Button>
        </div>
      </section>

      {porPagar.length > 0 ? (
        <Link to="/pagos" className="tarjeta tarjeta-interactiva flex items-center gap-3 border-warning/60 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning/25 text-warning-foreground">
            <Wallet className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">
              Tienes {porPagar.length} {porPagar.length === 1 ? "pago pendiente" : "pagos pendientes"}
            </span>
            <span className="block text-sm text-muted-foreground">
              Total por pagar: {formatearMoneda(porPagar.reduce((s, p) => s + p.monto, 0), moneda)}
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold uppercase">Próximas reservas</h2>
          <Link to="/reservas" className="text-sm font-semibold text-accent-foreground hover:underline">
            Ver todas
          </Link>
        </div>
        {proximas.length === 0 ? (
          <EstadoVacio icono={CalendarPlus} titulo="Sin reservas próximas" descripcion="Todavía no tienes partidos programados.">
            <Button asChild>
              <Link to="/reservar">Reservar cancha</Link>
            </Button>
          </EstadoVacio>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {proximas.slice(0, 4).map((reserva) => {
              const cancha = datos.canchas.find((c) => c.id === reserva.canchaId);
              return (
                <Link key={reserva.id} to="/reservas" className="tarjeta tarjeta-interactiva flex gap-4 p-3">
                  {cancha ? (
                    <img src={cancha.imagen} alt={cancha.nombre} className="size-24 shrink-0 rounded-xl object-cover" />
                  ) : null}
                  <div className="min-w-0 flex-1 py-1">
                    <p className="truncate font-semibold">{cancha?.nombre ?? "Cancha"}</p>
                    <p className="text-sm capitalize text-muted-foreground">{formatearFecha(reserva.fecha)}</p>
                    <p className="text-sm text-muted-foreground">{rangoHora(reserva.hora)}</p>
                    <InsigniaEstado estado={reserva.estado} className="mt-2" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-2xl font-bold uppercase">Accesos rápidos</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {accesos.map((acceso) => (
            <Link key={acceso.to} to={acceso.to} className="tarjeta tarjeta-interactiva p-5">
              <span className="grid size-11 place-items-center rounded-xl bg-primary/15 text-accent-foreground">
                <acceso.icono className="size-5" />
              </span>
              <p className="mt-3 font-display text-xl font-bold uppercase">{acceso.titulo}</p>
              <p className="truncate text-sm text-muted-foreground">{acceso.detalle}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
