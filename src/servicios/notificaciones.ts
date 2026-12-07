import { generarId } from "@/lib/formato";
import type { Datos, TipoNotificacion } from "@/tipos";
import { exito, type Resultado } from "./resultado";

// Agrega una notificación interna para un usuario y devuelve los datos actualizados.
// Las demás operaciones (reservas, pagos, compras) la usan para avisar al cliente.
export function conNotificacion(
  datos: Datos,
  usuarioId: string,
  tipo: TipoNotificacion,
  titulo: string,
  mensaje: string,
  ahora: Date = new Date(),
): Datos {
  return {
    ...datos,
    notificaciones: [
      {
        id: generarId("not"),
        usuarioId,
        tipo,
        titulo,
        mensaje,
        leida: false,
        fecha: ahora.toISOString(),
      },
      ...datos.notificaciones,
    ],
  };
}

// Marca una notificación como leída.
export function marcarLeida(datos: Datos, notificacionId: string): Resultado {
  return exito(
    {
      ...datos,
      notificaciones: datos.notificaciones.map((n) =>
        n.id === notificacionId ? { ...n, leida: true } : n,
      ),
    },
    null,
  );
}

// Marca como leídas todas las notificaciones de un usuario.
export function marcarTodasLeidas(datos: Datos, usuarioId: string): Resultado {
  return exito(
    {
      ...datos,
      notificaciones: datos.notificaciones.map((n) =>
        n.usuarioId === usuarioId ? { ...n, leida: true } : n,
      ),
    },
    null,
  );
}
