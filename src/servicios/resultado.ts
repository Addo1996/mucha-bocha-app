import type { Datos } from "@/tipos";

// Todas las operaciones de negocio devuelven un Resultado:
// - ok: true  -> trae los datos ya actualizados y un valor de respuesta.
// - ok: false -> trae el mensaje de error que se muestra al usuario.
// Las operaciones nunca modifican los datos recibidos: siempre devuelven una copia nueva.
export type Resultado<T = null> =
  | { ok: true; datos: Datos; valor: T }
  | { ok: false; error: string };

export function exito<T>(datos: Datos, valor: T): Resultado<T> {
  return { ok: true, datos, valor };
}

export function fallo(error: string): { ok: false; error: string } {
  return { ok: false, error };
}
