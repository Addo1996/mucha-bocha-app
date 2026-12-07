import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

// Convierte un número en un texto de dinero, por ejemplo 25 -> "$25.00".
export function formatearMoneda(valor: number, moneda = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: moneda }).format(valor);
}

// Devuelve la fecha local en formato yyyy-MM-dd. Es la clave que usan las reservas.
export function claveFecha(fecha: Date): string {
  return format(fecha, "yyyy-MM-dd");
}

// Convierte una clave yyyy-MM-dd en un objeto Date a medianoche local.
export function fechaDesdeClave(clave: string): Date {
  return parseISO(`${clave}T00:00:00`);
}

// Devuelve una copia de la fecha con los días indicados sumados (o restados).
export function sumarDias(fecha: Date, dias: number): Date {
  const copia = new Date(fecha);
  copia.setDate(copia.getDate() + dias);
  return copia;
}

// "2026-12-08" -> "martes 8 de diciembre"
export function formatearFecha(clave: string): string {
  return format(fechaDesdeClave(clave), "EEEE d 'de' MMMM", { locale: es });
}

// "2026-12-08" -> "08 dic"
export function formatearFechaCorta(clave: string): string {
  return format(fechaDesdeClave(clave), "dd MMM", { locale: es });
}

// Fecha y hora de un registro guardado en formato ISO.
export function formatearFechaHora(iso: string): string {
  return format(parseISO(iso), "d MMM yyyy, HH:mm", { locale: es });
}

// "19:00" -> "19:00 - 20:00" (cada reserva dura una hora).
export function rangoHora(hora: string): string {
  const [h = "0", m = "00"] = hora.split(":");
  const fin = (Number(h) + 1) % 24;
  return `${hora} - ${String(fin).padStart(2, "0")}:${m}`;
}

// Genera un identificador único sencillo para los registros del prototipo.
export function generarId(prefijo: string): string {
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

// Genera el código de referencia que el cliente usa al pagar, por ejemplo "RG-4F7K2Q".
export function generarReferencia(): string {
  return `RG-${Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "0")}`;
}
