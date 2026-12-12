
import {
  formatearFecha,
  generarId,
  generarReferencia,
  rangoHora,
} from "@/lib/formato";
import type { Datos, EstadoReserva, Pago, Reserva } from "@/tipos";
import { conNotificacion } from "./notificaciones";
import { exito, fallo, type Resultado } from "./resultado";

export type EstadoHorario = "disponible" | "reservado" | "no-disponible";

// Indica si una reserva sigue ocupando su horario.
function ocupaHorario(reserva: Reserva): boolean {
  return reserva.estado !== "cancelada";
}

function inicioDe(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00`);
}

// Comprueba si un horario está disponible para una cancha y fecha.
export function estadoHorario(
  datos: Datos,
  canchaId: string,
  fecha: string,
  hora: string,
  ahora: Date,
): EstadoHorario {
  const ocupado = datos.reservas.some(
    (r) =>
      r.canchaId === canchaId &&
      r.fecha === fecha &&
      r.hora === hora &&
      ocupaHorario(r),
  );

  if (ocupado) return "reservado";

  const horario = datos.horarios.find((h) => h.hora === hora);
  if (!horario || !horario.activo) return "no-disponible";

  const bloqueado = datos.bloqueos.some(
    (b) =>
      b.canchaId === canchaId &&
      b.fecha === fecha &&
      b.hora === hora,
  );

  if (bloqueado) return "no-disponible";

  if (inicioDe(fecha, hora) <= ahora) return "no-disponible";

  return "disponible";
}

// Crea el pago pendiente asociado a una reserva.
function crearPagoReserva(
  reservaId: string,
  usuarioId: string | null,
  precio: number,
  ahora: Date,
): Pago {
  return {
    id: generarId("pag"),
    usuarioId,
    concepto: "reserva",
    referenciaId: reservaId,
    monto: precio,
    referencia: generarReferencia(),
    metodo: null,
    comprobante: null,
    comprobanteNombre: null,
    estado: "pendiente",
    creadoEn: ahora.toISOString(),
    enviadoEn: null,
    revisadoEn: null,
  };
}

// Crea una reserva para un cliente registrado.
export function crearReserva(
  datos: Datos,
  entrada: {
    usuarioId: string;
    canchaId: string;
    fecha: string;
    hora: string;
  },
  ahora: Date,
): Resultado<{ reserva: Reserva; pago: Pago }> {
  const usuario = datos.usuarios.find(
    (u) => u.id === entrada.usuarioId,
  );

  if (!usuario || usuario.rol !== "cliente") {
    return fallo("Selecciona un cliente registrado válido.");
  }

  const cancha = datos.canchas.find(
    (c) => c.id === entrada.canchaId,
  );

  if (!cancha) return fallo("Selecciona una cancha.");

  if (!entrada.fecha || !entrada.hora) {
    return fallo("Selecciona una fecha y un horario.");
  }

  const estado = estadoHorario(
    datos,
    entrada.canchaId,
    entrada.fecha,
    entrada.hora,
    ahora,
  );

  if (estado === "reservado") {
    return fallo("Ese horario ya fue reservado. Elige otro horario disponible.");
  }

  if (estado === "no-disponible") {
    return fallo("Ese horario no está disponible.");
  }

  const reservaId = generarId("res");

  const reserva: Reserva = {
    id: reservaId,
    usuarioId: usuario.id,
    canchaId: cancha.id,
    fecha: entrada.fecha,
    hora: entrada.hora,
    precio: cancha.precioHora,
    estado: "pendiente",
    pagoId: "",
    recordatorioEnviado: false,
    creadaEn: ahora.toISOString(),
  };

  const pago = crearPagoReserva(
    reservaId,
    usuario.id,
    cancha.precioHora,
    ahora,
  );

  reserva.pagoId = pago.id;

  const actualizado = conNotificacion(
    {
      ...datos,
      reservas: [reserva, ...datos.reservas],
      pagos: [pago, ...datos.pagos],
    },
    usuario.id,
    "reserva",
    "Reserva registrada",
    `Tu reserva en ${cancha.nombre} para el ${formatearFecha(reserva.fecha)} (${rangoHora(reserva.hora)}) quedó pendiente de pago.`,
    ahora,
  );

  return exito(actualizado, { reserva, pago });
}

// Crea una reserva presencial para una persona sin cuenta.
export function crearReservaPresencial(
  datos: Datos,
  entrada: {
    clienteNombre: string;
    clienteTelefono: string;
    clienteCorreo?: string;
    canchaId: string;
    fecha: string;
    hora: string;
  },
  ahora: Date,
): Resultado<{ reserva: Reserva; pago: Pago }> {
  const nombre = entrada.clienteNombre.trim();
  const telefono = entrada.clienteTelefono.trim();
  const correo = entrada.clienteCorreo?.trim() ?? "";

  if (!nombre) return fallo("Escribe el nombre del cliente.");
  if (!telefono) return fallo("Escribe el teléfono del cliente.");

  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return fallo("Escribe un correo electrónico válido.");
  }

  const cancha = datos.canchas.find(
    (c) => c.id === entrada.canchaId,
  );

  if (!cancha) return fallo("Selecciona una cancha.");

  if (!entrada.fecha || !entrada.hora) {
    return fallo("Selecciona una fecha y un horario.");
  }

  const estado = estadoHorario(
    datos,
    entrada.canchaId,
    entrada.fecha,
    entrada.hora,
    ahora,
  );

  if (estado === "reservado") {
    return fallo("Ese horario ya fue reservado. Elige otro horario disponible.");
  }

  if (estado === "no-disponible") {
    return fallo("Ese horario no está disponible.");
  }

  const reservaId = generarId("res");

  const reserva: Reserva = {
    id: reservaId,
    usuarioId: null,
    clienteNombre: nombre,
    clienteTelefono: telefono,
    clienteCorreo: correo ?? "",
    canchaId: cancha.id,
    fecha: entrada.fecha,
    hora: entrada.hora,
    precio: cancha.precioHora,
    estado: "pendiente",
    pagoId: "",
    recordatorioEnviado: false,
    creadaEn: ahora.toISOString(),
  };

  const pago = crearPagoReserva(
    reservaId,
    null,
    cancha.precioHora,
    ahora,
  );

  reserva.pagoId = pago.id;

  const actualizado: Datos = {
    ...datos,
    reservas: [reserva, ...datos.reservas],
    pagos: [pago, ...datos.pagos],
  };

  return exito(actualizado, { reserva, pago });
}

// Modifica la fecha y el horario de una reserva existente.
export function modificarReserva(
  datos: Datos,
  reservaId: string,
  entrada: { fecha: string; hora: string },
  ahora: Date = new Date(),
): Resultado {
  const reserva = datos.reservas.find((r) => r.id === reservaId);

  if (!reserva) return fallo("La reserva no existe.");

  if (reserva.estado === "cancelada" || reserva.estado === "completada") {
    return fallo("No se puede modificar una reserva cancelada o completada.");
  }

  if (!entrada.fecha || !entrada.hora) {
    return fallo("Selecciona una fecha y un horario.");
  }

  const horario = datos.horarios.find((h) => h.hora === entrada.hora);

  if (!horario || !horario.activo) {
    return fallo("Ese horario no está disponible.");
  }

  if (inicioDe(entrada.fecha, entrada.hora) <= ahora) {
    return fallo("No puedes seleccionar una fecha u hora que ya pasó.");
  }

  const bloqueado = datos.bloqueos.some(
    (b) =>
      b.canchaId === reserva.canchaId &&
      b.fecha === entrada.fecha &&
      b.hora === entrada.hora,
  );

  if (bloqueado) return fallo("Ese horario está bloqueado.");

  const ocupado = datos.reservas.some(
    (r) =>
      r.id !== reserva.id &&
      r.canchaId === reserva.canchaId &&
      r.fecha === entrada.fecha &&
      r.hora === entrada.hora &&
      ocupaHorario(r),
  );

  if (ocupado) {
    return fallo("Ese horario ya está reservado. Elige otro.");
  }

  const actualizado: Datos = {
    ...datos,
    reservas: datos.reservas.map((r) =>
      r.id === reservaId
        ? { ...r, fecha: entrada.fecha, hora: entrada.hora }
        : r,
    ),
  };

  // Las reservas presenciales no tienen una cuenta a la cual notificar.
  if (!reserva.usuarioId) {
    return exito(actualizado, null);
  }

  const cancha = datos.canchas.find(
    (c) => c.id === reserva.canchaId,
  );

  return exito(
    conNotificacion(
      actualizado,
      reserva.usuarioId,
      "reserva",
      "Reserva modificada",
      `Tu reserva en ${cancha?.nombre ?? "la cancha"} fue modificada para el ${formatearFecha(entrada.fecha)} (${rangoHora(entrada.hora)}).`,
      ahora,
    ),
    null,
  );
}

const NOMBRE_ESTADO: Record<EstadoReserva, string> = {
  pendiente: "pendiente",
  confirmada: "confirmada",
  cancelada: "cancelada",
  completada: "completada",
};

// Cambia el estado de una reserva y notifica si tiene una cuenta registrada.
export function cambiarEstadoReserva(
  datos: Datos,
  reservaId: string,
  estado: EstadoReserva,
  ahora: Date = new Date(),
): Resultado {
  const reserva = datos.reservas.find((r) => r.id === reservaId);

  if (!reserva) return fallo("La reserva no existe.");

  if (reserva.estado === estado) return exito(datos, null);

  if (reserva.estado === "cancelada" && estado !== "cancelada") {
    const ocupado = datos.reservas.some(
      (r) =>
        r.id !== reserva.id &&
        r.canchaId === reserva.canchaId &&
        r.fecha === reserva.fecha &&
        r.hora === reserva.hora &&
        ocupaHorario(r),
    );

    if (ocupado) {
      return fallo("Ese horario ya está ocupado por otra reserva.");
    }
  }

  const cancha = datos.canchas.find(
    (c) => c.id === reserva.canchaId,
  );

  const actualizado: Datos = {
    ...datos,
    reservas: datos.reservas.map((r) =>
      r.id === reservaId ? { ...r, estado } : r,
    ),
  };

  if (!reserva.usuarioId) {
    return exito(actualizado, null);
  }

  return exito(
    conNotificacion(
      actualizado,
      reserva.usuarioId,
      "reserva",
      `Reserva ${NOMBRE_ESTADO[estado]}`,
      `Tu reserva en ${cancha?.nombre ?? "la cancha"} del ${formatearFecha(reserva.fecha)} (${rangoHora(reserva.hora)}) ahora está ${NOMBRE_ESTADO[estado]}.`,
      ahora,
    ),
    null,
  );
}

// Marca o desmarca un horario como no disponible.
export function alternarBloqueo(
  datos: Datos,
  canchaId: string,
  fecha: string,
  hora: string,
): Resultado {
  const reservado = datos.reservas.some(
    (r) =>
      r.canchaId === canchaId &&
      r.fecha === fecha &&
      r.hora === hora &&
      ocupaHorario(r),
  );

  if (reservado) {
    return fallo("Ese horario tiene una reserva activa. Cancélala primero.");
  }

  const existe = datos.bloqueos.some(
    (b) =>
      b.canchaId === canchaId &&
      b.fecha === fecha &&
      b.hora === hora,
  );

  const bloqueos = existe
    ? datos.bloqueos.filter(
        (b) =>
          !(b.canchaId === canchaId && b.fecha === fecha && b.hora === hora),
      )
    : [...datos.bloqueos, { canchaId, fecha, hora }];

  return exito({ ...datos, bloqueos }, null);
}

// Crea una nueva hora de reserva para todas las canchas.
export function agregarHorario(datos: Datos, hora: string): Resultado {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    return fallo("Escribe una hora válida (HH:mm).");
  }

  if (datos.horarios.some((h) => h.hora === hora)) {
    return fallo("Ese horario ya existe.");
  }

  const horarios = [
    ...datos.horarios,
    { id: generarId("hor"), hora, activo: true },
  ].sort((a, b) => a.hora.localeCompare(b.hora));

  return exito({ ...datos, horarios }, null);
}

// Activa o desactiva una hora base para todas las canchas.
export function alternarHorario(datos: Datos, horarioId: string): Resultado {
  return exito(
    {
      ...datos,
      horarios: datos.horarios.map((h) =>
        h.id === horarioId ? { ...h, activo: !h.activo } : h,
      ),
    },
    null,
  );
}

// Actualiza la tarifa por hora de una cancha.
export function actualizarPrecioCancha(
  datos: Datos,
  canchaId: string,
  precio: number,
): Resultado {
  if (!Number.isFinite(precio) || precio <= 0) {
    return fallo("El precio debe ser mayor a cero.");
  }

  return exito(
    {
      ...datos,
      canchas: datos.canchas.map((c) =>
        c.id === canchaId ? { ...c, precioHora: precio } : c,
      ),
    },
    null,
  );
}

// Tareas automáticas que se ejecutan al abrir la aplicación.
export function mantenimiento(datos: Datos, ahora: Date): Datos {
  let actual = datos;
  const UNA_HORA = 60 * 60 * 1000;

  for (const reserva of datos.reservas) {
    const inicio = inicioDe(reserva.fecha, reserva.hora).getTime();
    const faltan = inicio - ahora.getTime();

    if (
      reserva.estado === "confirmada" &&
      inicio + UNA_HORA < ahora.getTime()
    ) {
      actual = {
        ...actual,
        reservas: actual.reservas.map((r) =>
          r.id === reserva.id
            ? { ...r, estado: "completada" }
            : r,
        ),
      };

      continue;
    }

    // Los recordatorios internos solo aplican a clientes registrados.
    if (!reserva.usuarioId) continue;

    const activa =
      reserva.estado === "confirmada" ||
      reserva.estado === "pendiente";

    if (
      activa &&
      !reserva.recordatorioEnviado &&
      faltan > 0 &&
      faltan <= 24 * UNA_HORA
    ) {
      const cancha = actual.canchas.find(
        (c) => c.id === reserva.canchaId,
      );

      actual = conNotificacion(
        {
          ...actual,
          reservas: actual.reservas.map((r) =>
            r.id === reserva.id
              ? { ...r, recordatorioEnviado: true }
              : r,
          ),
        },
        reserva.usuarioId,
        "recordatorio",
        "Recordatorio de reserva",
        `Tienes una reserva en ${cancha?.nombre ?? "la cancha"} el ${formatearFecha(reserva.fecha)} a las ${reserva.hora}.`,
        ahora,
      );
    }
  }

  return actual;
}
