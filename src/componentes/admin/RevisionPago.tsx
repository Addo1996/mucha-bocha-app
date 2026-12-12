
import { Check, X, Landmark, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilaDato } from "@/componentes/Bloques";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { useAccion, useDatos } from "@/contexto/DatosContexto";
import { formatearFecha, formatearMoneda, rangoHora } from "@/lib/formato";
import { estadoVisiblePago, revisarPago } from "@/servicios/pagos";
import { registrarAuditoria } from "@/servicios/auditoria";
import type { Pago } from "@/tipos";

// Revisión compartida de pagos: muestra el comprobante y actualiza reserva o compra al decidir.
export function RevisionPago({ pago }: { pago: Pago }) {
  // Obtenemos los datos y el usuario que revisa el pago.
  const { datos, usuario } = useDatos();
  const accion = useAccion();

  // Identificamos al cliente registrado, si existe.
  const cliente = pago.usuarioId
    ? datos.usuarios.find((u) => u.id === pago.usuarioId)
    : null;

  const reserva = datos.reservas.find((r) => r.id === pago.referenciaId);
  const cancha = datos.canchas.find((c) => c.id === reserva?.canchaId);
  const pedido = datos.pedidos.find((p) => p.id === pago.referenciaId);

  // Los clientes presenciales tienen sus datos guardados en la reserva.
  const nombreCliente =
    cliente?.nombre ?? reserva?.clienteNombre ?? "Cliente presencial";

  const correoCliente =
    cliente?.correo ?? reserva?.clienteCorreo ?? "No registrado";

  const telefonoCliente =
    cliente?.telefono ?? reserva?.clienteTelefono ?? "No registrado";

  return (
    <div className="space-y-4">
      <div className="divide-y">
        <FilaDato etiqueta="Cliente">{nombreCliente}</FilaDato>
        <FilaDato etiqueta="Correo">{correoCliente}</FilaDato>
        <FilaDato etiqueta="Teléfono">{telefonoCliente}</FilaDato>
        <FilaDato etiqueta="Referencia">{pago.referencia}</FilaDato>
        <FilaDato etiqueta="Monto">
          {formatearMoneda(pago.monto, datos.configuracion.moneda)}
        </FilaDato>
        <FilaDato etiqueta="Método">
          {pago.metodo === "qr"
            ? "Código QR"
            : pago.metodo === "transferencia"
              ? "Transferencia"
              : "Sin enviar"}
        </FilaDato>
        <FilaDato etiqueta="Estado">
          <InsigniaEstado estado={estadoVisiblePago(pago)} />
        </FilaDato>

        {reserva ? (
          <>
            <FilaDato etiqueta="Cancha">{cancha?.nombre}</FilaDato>
            <FilaDato etiqueta="Fecha">
              {formatearFecha(reserva.fecha)}
            </FilaDato>
            <FilaDato etiqueta="Hora">
              {rangoHora(reserva.hora)}
            </FilaDato>
          </>
        ) : null}
      </div>

      {pedido ? (
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <ShoppingBag className="size-4" />
            Productos
          </h3>

          {pedido.items.map((i) => (
            <FilaDato
              key={i.productoId}
              etiqueta={`${i.cantidad} × ${i.nombre}`}
            >
              {formatearMoneda(
                i.cantidad * i.precio,
                datos.configuracion.moneda,
              )}
            </FilaDato>
          ))}
        </div>
      ) : null}

      {pago.comprobante ? (
        <div>
          <p className="mb-2 break-words text-sm text-muted-foreground">
            {pago.comprobanteNombre}
          </p>
          <img
            src={pago.comprobante}
            alt="Comprobante de pago"
            className="mx-auto max-h-72 max-w-full rounded-md border object-contain"
          />
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Landmark className="size-4 shrink-0" />
          {pago.metodo === "qr"
            ? "Pago QR enviado sin imagen adjunta."
            : "El cliente no ha adjuntado un comprobante."}
        </p>
      )}

      {pago.estado === "pendiente" ? (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={pago.metodo === null}
            onClick={() =>
              accion((d) => {
                // Ejecutamos la aprobación mediante el servicio existente.
                const resultado = revisarPago(
                  d,
                  pago.id,
                  true,
                  new Date(),
                );

                if (!resultado.ok) return resultado;

                // Registramos quién aprobó el pago.
                const datosAuditados = registrarAuditoria(
                  resultado.datos,
                  {
                    usuarioId: usuario?.id ?? "desconocido",
                    nombreUsuario:
                      usuario?.nombre ?? "Usuario desconocido",
                    accion: "aprobar",
                    modulo: "Pagos",
                    descripcion: `Aprobó el pago ${pago.referencia} por $${pago.monto.toFixed(2)}.`,
                  },
                );

                return {
                  ...resultado,
                  datos: datosAuditados,
                };
              }, "Pago aprobado.")
            }
          >
            <Check />
            Aprobar pago
          </Button>

          <Button
            variant="destructive"
            onClick={() =>
              accion((d) => {
                // Ejecutamos el rechazo mediante el servicio existente.
                const resultado = revisarPago(
                  d,
                  pago.id,
                  false,
                  new Date(),
                );

                if (!resultado.ok) return resultado;

                // Registramos quién rechazó el pago.
                const datosAuditados = registrarAuditoria(
                  resultado.datos,
                  {
                    usuarioId: usuario?.id ?? "desconocido",
                    nombreUsuario:
                      usuario?.nombre ?? "Usuario desconocido",
                    accion: "rechazar",
                    modulo: "Pagos",
                    descripcion: `Rechazó el pago ${pago.referencia} por $${pago.monto.toFixed(2)}.`,
                  },
                );

                return {
                  ...resultado,
                  datos: datosAuditados,
                };
              }, "Pago rechazado.")
            }
          >
            <X />
            Rechazar pago
          </Button>
        </div>
      ) : null}
    </div>
  );
}
