
import { formatearMoneda } from "@/lib/formato";
import type {
  Configuracion,
  Datos,
  MetodoPago,
  Pago,
} from "@/tipos";
import { conNotificacion } from "./notificaciones";
import { exito, fallo, type Resultado } from "./resultado";
import { devolverStock } from "./tienda";

// El cliente registrado informa que pagó.
// La transferencia exige comprobante; el pago por QR es opcional.
// El pago sigue pendiente hasta que el administrador lo revise.
export function enviarComprobante(
  datos: Datos,
  pagoId: string,
  entrada: {
    metodo: MetodoPago;
    comprobante: string | null;
    comprobanteNombre: string | null;
  },
  ahora: Date,
): Resultado {
  const pago = datos.pagos.find((p) => p.id === pagoId);

  if (!pago) return fallo("El pago no existe.");

  if (pago.estado !== "pendiente") {
    return fallo("Este pago ya fue revisado.");
  }

  // Los pagos presenciales deben ser gestionados por el operador.
  if (!pago.usuarioId) {
    return fallo("Los pagos presenciales deben ser gestionados por el operador.");
  }

  if (entrada.metodo === "transferencia" && !entrada.comprobante) {
    return fallo("Adjunta el comprobante de la transferencia.");
  }

  if (entrada.metodo === "efectivo") {
    return fallo("El pago en efectivo debe registrarse desde el operador.");
  }

  const actualizado: Datos = {
    ...datos,
    pagos: datos.pagos.map((p) =>
      p.id === pagoId
        ? {
            ...p,
            metodo: entrada.metodo,
            comprobante: entrada.comprobante,
            comprobanteNombre: entrada.comprobanteNombre,
            enviadoEn: ahora.toISOString(),
          }
        : p,
    ),
  };

  return exito(
    conNotificacion(
      actualizado,
      pago.usuarioId,
      "pago",
      "Pago en revisión",
      `Recibimos tu pago de ${formatearMoneda(pago.monto, datos.configuracion.moneda)} (ref. ${pago.referencia}). El administrador lo revisará pronto.`,
      ahora,
    ),
    null,
  );
}

// Registra y confirma directamente un pago de una reserva presencial.
// El operador puede registrar efectivo o transferencia bancaria.
export function registrarPagoPresencial(
  datos: Datos,
  pagoId: string,
  entrada: {
    metodo: "efectivo" | "transferencia";
    comprobante: string | null;
    comprobanteNombre: string | null;
  },
  ahora: Date,
): Resultado {
  const pago = datos.pagos.find((p) => p.id === pagoId);

  if (!pago) return fallo("El pago no existe.");

  if (pago.usuarioId !== null) {
    return fallo("Este pago no pertenece a un cliente presencial.");
  }

  if (pago.concepto !== "reserva") {
    return fallo("Esta operación solo permite pagos de reservas.");
  }

  if (pago.estado !== "pendiente") {
    return fallo("Este pago ya fue registrado o revisado.");
  }

  if (
    entrada.metodo !== "efectivo" &&
    entrada.metodo !== "transferencia"
  ) {
    return fallo("Selecciona un método de pago válido.");
  }

  // Las transferencias deben tener un comprobante adjunto.
  if (entrada.metodo === "transferencia" && !entrada.comprobante) {
    return fallo("Adjunta el comprobante de la transferencia.");
  }

  const reserva = datos.reservas.find(
    (r) => r.id === pago.referenciaId,
  );

  if (!reserva) return fallo("No se encontró la reserva asociada al pago.");

  if (reserva.estado !== "pendiente") {
    return fallo("La reserva ya no está pendiente de pago.");
  }

  const actualizado: Datos = {
    ...datos,
    pagos: datos.pagos.map((p) =>
      p.id === pagoId
        ? {
            ...p,
            metodo: entrada.metodo,
            comprobante:
              entrada.metodo === "transferencia"
                ? entrada.comprobante
                : null,
            comprobanteNombre:
              entrada.metodo === "transferencia"
                ? entrada.comprobanteNombre
                : null,
            estado: "aprobado",
            enviadoEn: ahora.toISOString(),
            revisadoEn: ahora.toISOString(),
          }
        : p,
    ),
    reservas: datos.reservas.map((r) =>
      r.id === reserva.id
        ? { ...r, estado: "confirmada" }
        : r,
    ),
  };

  return exito(actualizado, null);
}

// El administrador aprueba o rechaza un pago de cliente registrado.
// El resultado se refleja en la reserva o el pedido correspondiente.
export function revisarPago(
  datos: Datos,
  pagoId: string,
  aprobado: boolean,
  ahora: Date,
): Resultado {
  const pago = datos.pagos.find((p) => p.id === pagoId);

  if (!pago) return fallo("El pago no existe.");

  if (pago.estado !== "pendiente") {
    return fallo("Este pago ya fue revisado.");
  }

  if (aprobado && pago.metodo === null) {
    return fallo("El cliente todavía no ha enviado su pago.");
  }

  let actualizado: Datos = {
    ...datos,
    pagos: datos.pagos.map((p) =>
      p.id === pagoId
        ? {
            ...p,
            estado: aprobado ? "aprobado" : "rechazado",
            revisadoEn: ahora.toISOString(),
          }
        : p,
    ),
  };

  if (pago.concepto === "reserva") {
    actualizado = {
      ...actualizado,
      reservas: actualizado.reservas.map((r) =>
        r.id === pago.referenciaId
          ? { ...r, estado: aprobado ? "confirmada" : "cancelada" }
          : r,
      ),
    };
  } else {
    const pedido = actualizado.pedidos.find(
      (p) => p.id === pago.referenciaId,
    );

    actualizado = {
      ...actualizado,
      pedidos: actualizado.pedidos.map((p) =>
        p.id === pago.referenciaId
          ? { ...p, estado: aprobado ? "pagado" : "rechazado" }
          : p,
      ),
    };

    if (!aprobado && pedido) {
      actualizado = devolverStock(actualizado, pedido, ahora);
    }
  }

  const monto = formatearMoneda(
    pago.monto,
    datos.configuracion.moneda,
  );

  const esReserva = pago.concepto === "reserva";

  // Solo notificamos a clientes que tienen una cuenta registrada.
  if (pago.usuarioId) {
    actualizado = conNotificacion(
      actualizado,
      pago.usuarioId,
      esReserva ? "pago" : "compra",
      aprobado ? "Pago aprobado" : "Pago rechazado",
      aprobado
        ? `Tu pago de ${monto} fue aprobado. ${esReserva ? "Tu reserva está confirmada." : "Tu compra está lista para retirar en la cancha."}`
        : `Tu pago de ${monto} fue rechazado. ${esReserva ? "La reserva fue cancelada." : "El pedido fue anulado."}`,
      ahora,
    );
  }

  return exito(actualizado, null);
}

// Actualiza los datos bancarios de demostración y el stock mínimo.
export function actualizarConfiguracion(
  datos: Datos,
  cambios: Partial<Configuracion>,
): Resultado {
  const configuracion = { ...datos.configuracion, ...cambios };

  if (!configuracion.banco.trim() || !configuracion.titular.trim()) {
    return fallo("Completa el banco y el titular.");
  }

  if (!configuracion.numeroCuenta.trim()) {
    return fallo("Completa el número de cuenta.");
  }

  if (
    !Number.isInteger(configuracion.stockMinimo) ||
    configuracion.stockMinimo < 0
  ) {
    return fallo(
      "El stock mínimo debe ser un número entero igual o mayor a cero.",
    );
  }

  return exito({ ...datos, configuracion }, null);
}

// Estado que se muestra al cliente y al administrador.
// Un pago pendiente puede estar por pagar o en revisión.
export function estadoVisiblePago(pago: Pago): string {
  if (pago.estado !== "pendiente") return pago.estado;

  return pago.metodo === null ? "por-pagar" : "en-revision";
}
