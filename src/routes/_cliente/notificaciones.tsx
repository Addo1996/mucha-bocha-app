import { createFileRoute } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearFechaHora } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { marcarLeida, marcarTodasLeidas } from "@/servicios/notificaciones";

export const Route = createFileRoute("/_cliente/notificaciones")({
  head: () => cabecera("Notificaciones", "Avisos de tus reservas, pagos y compras."),
  component: PantallaNotificaciones,
});

// Notificaciones internas simuladas. Al tocar una se marca como leída.
function PantallaNotificaciones() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();
  const mias = datos.notificaciones.filter((n) => n.usuarioId === usuario.id);
  const sinLeer = mias.filter((n) => !n.leida).length;

  return (
    <div>
      <EncabezadoPagina titulo="Notificaciones" descripcion={sinLeer > 0 ? `${sinLeer} sin leer` : "Estás al día."}>
        <Button
          variant="outline"
          disabled={sinLeer === 0}
          onClick={() => accion((d) => marcarTodasLeidas(d, usuario.id), "Notificaciones marcadas como leídas.")}
        >
          <CheckCheck /> Marcar todas como leídas
        </Button>
      </EncabezadoPagina>
      {mias.length === 0 ? (
        <EstadoVacio icono={Bell} titulo="Sin notificaciones" descripcion="Aquí verás los avisos de tus reservas, pagos y compras." />
      ) : (
        <ul className="space-y-3">
          {mias.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => (n.leida ? null : accion((d) => marcarLeida(d, n.id)))}
                className={cn("tarjeta flex w-full gap-3 p-4 text-left", n.leida ? "opacity-70" : "border-primary/60")}
              >
                <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.leida ? "bg-muted-foreground/40" : "bg-primary")} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{n.titulo}</span>
                  <span className="block text-sm text-muted-foreground">{n.mensaje}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{formatearFechaHora(n.fecha)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
