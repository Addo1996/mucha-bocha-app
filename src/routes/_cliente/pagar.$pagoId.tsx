import { createFileRoute, Link } from "@tanstack/react-router";
import { Landmark, QrCode, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EstadoVacio, FilaDato } from "@/componentes/Bloques";
import { CodigoQR } from "@/componentes/CodigoQR";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { comprimirImagen } from "@/lib/imagenes";
import { cn } from "@/lib/utils";
import { enviarComprobante, estadoVisiblePago } from "@/servicios/pagos";
import { registrarAuditoria } from "@/servicios/auditoria";
import type { MetodoPago } from "@/tipos";

export const Route = createFileRoute("/_cliente/pagar/$pagoId")({
  head: () => cabecera("Pagar", "Elige el método de pago y envía tu comprobante."),
  component: PantallaPagar,
});

// Pago simulado: el cliente elige el método, adjunta un comprobante de demostración
// y el administrador lo aprueba o rechaza. No se realiza ningún cobro real.
function PantallaPagar() {
  const { pagoId } = Route.useParams();
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();
  const [metodo, setMetodo] = useState<MetodoPago>("transferencia");
  const [comprobante, setComprobante] = useState<string | null>(null);
  const [nombreArchivo, setNombreArchivo] = useState<string | null>(null);

  const pago = datos.pagos.find((p) => p.id === pagoId && p.usuarioId === usuario.id);
  const config = datos.configuracion;

  if (!pago) {
    return (
      <EstadoVacio icono={Landmark} titulo="Pago no encontrado" descripcion="Este pago no existe o pertenece a otra cuenta.">
        <Button asChild>
          <Link to="/pagos">Ver mis pagos</Link>
        </Button>
      </EstadoVacio>
    );
  }

  const monto = formatearMoneda(pago.monto, config.moneda);
  const porPagar = pago.estado === "pendiente" && pago.metodo === null;

  // Reduce la imagen elegida antes de guardarla junto al pago.
  async function alElegirArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    if (!archivo) return;
    try {
      setComprobante(await comprimirImagen(archivo));
      setNombreArchivo(archivo.name);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo leer la imagen.");
    }
  }

  function enviar() {
    if (!pago) return;

    accion(
      (d) => {
        // Enviamos el comprobante mediante el servicio existente.
        const resultadoPago = enviarComprobante(
          d,
          pago.id,
          {
            metodo,
            comprobante,
            comprobanteNombre: nombreArchivo,
          },
          new Date(),
        );

        if (!resultadoPago.ok) return resultadoPago;

        // Registramos el envío del comprobante en la auditoría.
        const datosAuditados = registrarAuditoria(resultadoPago.datos, {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "crear",
          modulo: "Pagos",
          descripcion: `Envió el comprobante del pago ${pago.referencia} por $${pago.monto.toFixed(2)} mediante ${metodo}.`,
        });

        return {
          ...resultadoPago,
          datos: datosAuditados,
        };
      },
      "Pago enviado. El administrador lo revisará.",
    );
  }

  const metodos: { valor: MetodoPago; etiqueta: string; icono: typeof Landmark }[] = [
    { valor: "transferencia", etiqueta: "Transferencia bancaria", icono: Landmark },
    { valor: "qr", etiqueta: "Código QR", icono: QrCode },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <EncabezadoPagina
        titulo="Pagar"
        descripcion={pago.concepto === "reserva" ? "Pago de tu reserva de cancha." : "Pago de tu compra en la tienda."}
      />

      <div className="tarjeta p-5">
        <div className="divide-y">
          <FilaDato etiqueta="Valor a pagar"><span className="font-display text-2xl">{monto}</span></FilaDato>
          <FilaDato etiqueta="Referencia">{pago.referencia}</FilaDato>
          <FilaDato etiqueta="Estado"><InsigniaEstado estado={estadoVisiblePago(pago)} /></FilaDato>
        </div>
      </div>

      {porPagar ? (
        <>
          <h2 className="mb-3 mt-6 text-xl font-bold uppercase">Método de pago</h2>
          <div className="grid grid-cols-2 gap-2">
            {metodos.map((m) => (
              <button
                key={m.valor}
                type="button"
                onClick={() => setMetodo(m.valor)}
                aria-pressed={metodo === m.valor}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border-2 px-3 py-4 text-sm font-semibold transition-colors",
                  metodo === m.valor
                    ? "border-primary bg-primary/12 text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/50",
                )}
              >
                <m.icono className="size-6" /> {m.etiqueta}
              </button>
            ))}
          </div>

          <div className="tarjeta mt-4 p-5">
            {metodo === "transferencia" ? (
              <div className="divide-y">
                <FilaDato etiqueta="Banco">{config.banco}</FilaDato>
                <FilaDato etiqueta="Titular">{config.titular}</FilaDato>
                <FilaDato etiqueta="Tipo de cuenta">{config.tipoCuenta}</FilaDato>
                <FilaDato etiqueta="Número de cuenta">{config.numeroCuenta}</FilaDato>
                <FilaDato etiqueta="Valor a pagar">{monto}</FilaDato>
                <FilaDato etiqueta="Referencia">{pago.referencia}</FilaDato>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-center">
                <CodigoQR texto={pago.referencia} />
                <p className="text-sm text-muted-foreground">
                  Código de demostración por {monto}. No realiza ningún cobro real.
                </p>
              </div>
            )}

            <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-4 transition-colors hover:border-primary">
              <Upload className="size-5 shrink-0 text-accent-foreground" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-semibold">
                  {metodo === "transferencia" ? "Adjuntar comprobante" : "Adjuntar comprobante (opcional)"}
                </span>
                <span className="block truncate text-muted-foreground">{nombreArchivo ?? "Imagen JPG o PNG"}</span>
              </span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => void alElegirArchivo(e)} />
            </label>
            {comprobante ? (
              <img src={comprobante} alt="Comprobante adjunto" className="mt-3 max-h-64 rounded-xl border object-contain" />
            ) : null}

            <Button size="lg" className="mt-4 h-12 w-full text-base font-bold" onClick={enviar}>
              Enviar pago
            </Button>
          </div>
        </>
      ) : (
        <div className="tarjeta mt-4 p-5">
          <p className="text-sm text-muted-foreground">
            {pago.estado === "pendiente"
              ? "Ya enviaste este pago. El administrador lo revisará pronto."
              : pago.estado === "aprobado"
                ? "Este pago fue aprobado."
                : "Este pago fue rechazado."}
          </p>
          {pago.comprobante ? (
            <img src={pago.comprobante} alt="Comprobante enviado" className="mt-3 max-h-64 rounded-xl border object-contain" />
          ) : null}
          <Button asChild variant="outline" className="mt-4">
            <Link to="/pagos">Ver mis pagos</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
