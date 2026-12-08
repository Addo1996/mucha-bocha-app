import { createFileRoute, Link } from "@tanstack/react-router";
import { Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearFechaHora, formatearMoneda } from "@/lib/formato";
import { estadoVisiblePago } from "@/servicios/pagos";

export const Route = createFileRoute("/_cliente/pagos")({
  head: () => cabecera("Mis pagos", "Consulta el estado de tus pagos."),
  component: PantallaPagos,
});

// Lista de pagos del cliente (reservas y compras) con su estado.
function PantallaPagos() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const pagos = datos.pagos
    .filter((p) => p.usuarioId === usuario.id)
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  return (
    <div>
      <EncabezadoPagina titulo="Mis pagos" descripcion="Pagos de tus reservas y compras." />
      {pagos.length === 0 ? (
        <EstadoVacio icono={Wallet} titulo="Sin pagos" descripcion="Cuando reserves o compres, tus pagos aparecerán aquí." />
      ) : (
        <ul className="space-y-3">
          {pagos.map((pago) => {
            const porPagar = pago.estado === "pendiente" && pago.metodo === null;
            return (
              <li key={pago.id} className="tarjeta flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {pago.concepto === "reserva" ? "Reserva de cancha" : "Compra en tienda"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Ref. {pago.referencia} · {formatearFechaHora(pago.creadoEn)}
                  </p>
                </div>
                <span className="font-display text-xl font-bold">
                  {formatearMoneda(pago.monto, datos.configuracion.moneda)}
                </span>
                <InsigniaEstado estado={estadoVisiblePago(pago)} />
                <Button asChild variant={porPagar ? "default" : "outline"} size="sm">
                  <Link to="/pagar/$pagoId" params={{ pagoId: pago.id }}>
                    {porPagar ? "Pagar" : "Ver"}
                  </Link>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
