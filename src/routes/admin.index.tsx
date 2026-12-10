import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Package,
  TriangleAlert,
  ShoppingBag,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina, TarjetaEstadistica } from "@/componentes/Bloques";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { claveFecha, formatearFecha, formatearMoneda } from "@/lib/formato";
import { calcularEstadisticas } from "@/servicios/reportes";

export const Route = createFileRoute("/admin/")({
  head: () =>
    cabecera("Panel administrativo", "Reservas, ventas y actividad del negocio en ReservaGol."),
  component: PanelAdmin,
});

// Resumen del negocio con accesos a reservas y pagos que esperan revisión.
function PanelAdmin() {
  const { datos } = useDatos();
  const cifras = calcularEstadisticas(datos);
  const moneda = datos.configuracion.moneda;
  const hoy = claveFecha(new Date());
  const proximas = datos.reservas
    .filter((r) => r.fecha >= hoy && r.estado !== "cancelada")
    .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))
    .slice(0, 5);
  return (
    <div className="space-y-8">
      <EncabezadoPagina
        titulo="Panel administrativo"
        descripcion="La actividad de ReservaGol, en un solo lugar."
      >
        <Button asChild variant="outline">
          <Link to="/admin/reportes">
            <ArrowUpRight />
            Ver reportes
          </Link>
        </Button>
      </EncabezadoPagina>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <TarjetaEstadistica
          titulo="Total de reservas"
          valor={cifras.totalReservas}
          icono={CalendarDays}
        />
        <TarjetaEstadistica
          titulo="Reservas pendientes"
          valor={cifras.reservasPendientes}
          icono={CalendarClock}
        />
        <TarjetaEstadistica
          titulo="Reservas confirmadas"
          valor={cifras.reservasConfirmadas}
          icono={CalendarCheck}
        />
        <TarjetaEstadistica
          titulo="Productos disponibles"
          valor={cifras.productosDisponibles}
          icono={Package}
        />
        <TarjetaEstadistica
          titulo="Productos con stock bajo"
          valor={cifras.productosStockBajo}
          icono={TriangleAlert}
          alerta
        />
        <TarjetaEstadistica
          titulo="Ventas totales"
          valor={formatearMoneda(cifras.ventasTotales, moneda)}
          icono={ShoppingBag}
          detalle="Compras con pago aprobado"
        />
      </div>
      <Link to="/admin/pagos" className="flex items-center gap-4 border-y border-border py-5">
        <Wallet className="size-7 text-accent-foreground" />
        <div className="flex-1">
          <h2 className="text-xl font-bold uppercase">
            {cifras.pagosPorRevisar} pagos por revisar
          </h2>
          <p className="text-sm text-muted-foreground">Comprobantes enviados por los clientes</p>
        </div>
        <ArrowUpRight className="size-5" />
      </Link>
      <section>
        <div className="mb-4 flex justify-between gap-3">
          <h2 className="text-2xl font-bold uppercase">Próximos partidos</h2>
          <Link
            to="/admin/reservas"
            className="text-sm font-semibold text-accent-foreground hover:underline"
          >
            Ver reservas
          </Link>
        </div>
        <div className="divide-y border-y">
          {proximas.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-semibold">
                  {datos.usuarios.find((u) => u.id === r.usuarioId)?.nombre}
                </p>
                <p className="text-sm text-muted-foreground">
                  {datos.canchas.find((c) => c.id === r.canchaId)?.nombre}
                </p>
              </div>
              <div className="text-sm">
                <p className="capitalize">{formatearFecha(r.fecha)}</p>
                <p className="text-muted-foreground">{r.hora}</p>
              </div>
              <InsigniaEstado estado={r.estado} />
            </div>
          ))}
          {proximas.length === 0 ? (
            <p className="py-6 text-muted-foreground">No hay partidos próximos.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
