
import { createFileRoute } from "@tanstack/react-router";
import { Eye, Wallet } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { Selector } from "@/componentes/admin/Selector";
import { RevisionPago } from "@/componentes/admin/RevisionPago";
import { useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { estadoVisiblePago } from "@/servicios/pagos";

export const Route = createFileRoute("/operador/pagos")({
  head: () =>
    cabecera(
      "Gestión de pagos",
      "Consulta comprobantes, aprueba o rechaza pagos de reservas y compras.",
    ),
  component: PagosOperador,
});

// Permite consultar y revisar pagos sin modificar la configuración general.
function PagosOperador() {
  const { datos } = useDatos();
  const [filtro, setFiltro] = useState("en-revision");
  const [pagoId, setPagoId] = useState<string | null>(null);

  const pago = datos.pagos.find((p) => p.id === pagoId);
  const pagos = datos.pagos.filter(
    (p) => !filtro || estadoVisiblePago(p) === filtro,
  );
  const c = datos.configuracion;

  return (
    <div>
      <EncabezadoPagina
        titulo="Gestión de pagos"
        descripcion="Consulta comprobantes y gestiona los pagos de reservas y compras."
      />

      <div className="mb-5 max-w-xs">
        <Selector
          id="filtro-pago"
          etiqueta="Estado"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        >
          <option value="">Todos los pagos</option>
          <option value="en-revision">En revisión</option>
          <option value="por-pagar">Por pagar</option>
          <option value="aprobado">Aprobados</option>
          <option value="rechazado">Rechazados</option>
        </Selector>
      </div>

      {pagos.length === 0 ? (
        <EstadoVacio
          icono={Wallet}
          titulo="Sin pagos en este estado"
          descripcion="Cambia el filtro para consultar otros pagos."
        />
      ) : (
        <div className="divide-y border-y">
          {pagos.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center gap-4 py-4"
            >
              <div className="min-w-40 flex-1">
                <p className="font-semibold">
                  {datos.usuarios.find((u) => u.id === p.usuarioId)?.nombre}
                </p>
                <p className="text-sm text-muted-foreground">
                  {p.concepto === "reserva"
                    ? "Reserva de cancha"
                    : "Compra en tienda"}{" "}
                  · {p.referencia}
                </p>
              </div>

              <p className="font-bold">
                {formatearMoneda(p.monto, c.moneda)}
              </p>

              <InsigniaEstado estado={estadoVisiblePago(p)} />

              <Button variant="outline" onClick={() => setPagoId(p.id)}>
                <Eye />
                Revisar
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={pagoId !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setPagoId(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Revisar pago</DialogTitle>
            <DialogDescription>
              Puedes aprobar o rechazar el comprobante. La decisión actualizará
              la reserva o el pedido y notificará al cliente.
            </DialogDescription>
          </DialogHeader>

          {pago ? <RevisionPago pago={pago} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
