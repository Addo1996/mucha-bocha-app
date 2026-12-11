
import type { Datos, RegistroAuditoria, TipoAccionAuditoria } from "@/tipos";

// Información necesaria para registrar una actividad del sistema.
interface EntradaAuditoria {
  usuarioId: string;
  nombreUsuario: string;
  accion: TipoAccionAuditoria;
  modulo: string;
  descripcion: string;
}

// Registra una actividad y devuelve los datos con el historial actualizado.
export function registrarAuditoria(
  datos: Datos,
  entrada: EntradaAuditoria,
): Datos {
  const registro: RegistroAuditoria = {
    id: crypto.randomUUID(),
    usuarioId: entrada.usuarioId,
    nombreUsuario: entrada.nombreUsuario,
    accion: entrada.accion,
    modulo: entrada.modulo,
    descripcion: entrada.descripcion,
    fecha: new Date().toISOString(),
  };

  return {
    ...datos,

    // Agrega el registro más reciente al inicio del historial.
    auditoria: [registro, ...(datos.auditoria ?? [])],
  };
}
