import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, CalendarX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { claveFecha, formatearFecha, formatearMoneda, rangoHora } from "@/lib/formato";
import { estadoVisiblePago } from "@/servicios/pagos";
import type { Reserva } from "@/tipos";

export const Route = createFileRoute("/_cliente/reservas")({
  head: () => cabecera("Mis reservas", "Consulta tus reservas y su estado."),
  component: PantallaReservas,
});

function PantallaReservas() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const hoy = claveFecha(new Date());
  const moneda = datos.configuracion.moneda;

  const mias = datos.reservas.filter((r) => r.usuarioId === usuario.id);
  const esProxima = (r: Reserva) =>
    r.fecha >= hoy && (r.estado === "pendiente" || r.estado === "confirmada");
  const proximas = mias
    .filter(esProxima)
    .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
  const historial = mias
    .filter((r) => !esProxima(r))
    .sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));

  const lista = (reservas: Reserva[], vacio: string) =>
    reservas.length === 0 ? (
      <EstadoVacio icono={CalendarX} titulo="Nada por aquí" descripcion={vacio}>
        <Button asChild>
          <Link to="/reservar">Reservar cancha</Link>
        </Button>
      </EstadoVacio>
    ) : (
      <div className="grid gap-4 lg:grid-cols-2">
        {reservas.map((reserva) => {
          const cancha = datos.canchas.find((c) => c.id === reserva.canchaId);
          const pago = datos.pagos.find((p) => p.id === reserva.pagoId);
          const porPagar = pago && pago.estado === "pendiente" && pago.metodo === null;
          return (
            <article key={reserva.id} className="tarjeta flex flex-col gap-4 p-3 sm:flex-row">
              {cancha ? (
                <img src={cancha.imagen} alt={cancha.nombre} className="h-36 w-full shrink-0 rounded-xl object-cover sm:size-32" />
              ) : null}
              <div className="min-w-0 flex-1 px-1 pb-1 sm:py-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-display text-xl font-bold uppercase leading-tight">{cancha?.nombre ?? "Cancha"}</p>
                  <InsigniaEstado estado={reserva.estado} />
                </div>
                <p className="mt-1 text-sm capitalize text-muted-foreground">{formatearFecha(reserva.fecha)}</p>
                <p className="text-sm text-muted-foreground">{rangoHora(reserva.hora)}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-xl font-bold">{formatearMoneda(reserva.precio, moneda)}</span>
                  {pago ? (
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      Pago <InsigniaEstado estado={estadoVisiblePago(pago)} />
                    </span>
                  ) : null}
                </div>
                {porPagar && reserva.estado === "pendiente" ? (
                  <Button asChild className="mt-3 w-full font-bold">
                    <Link to="/pagar/$pagoId" params={{ pagoId: pago.id }}>
                      Pagar reserva
                    </Link>
                  </Button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    );

  return (
    <div>
      <EncabezadoPagina titulo="Mis reservas" descripcion="Tus partidos programados y el historial.">
        <Button asChild>
          <Link to="/reservar">
            <CalendarPlus /> Nueva reserva
          </Link>
        </Button>
      </EncabezadoPagina>
      <Tabs defaultValue="proximas">
        <TabsList>
          <TabsTrigger value="proximas">Próximas ({proximas.length})</TabsTrigger>
          <TabsTrigger value="historial">Historial ({historial.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="proximas" className="mt-4">
          {lista(proximas, "No tienes reservas próximas.")}
        </TabsContent>
        <TabsContent value="historial" className="mt-4">
          {lista(historial, "Aquí aparecerán tus reservas pasadas y canceladas.")}
        </TabsContent>
      </Tabs>
    </div>
  );
}
