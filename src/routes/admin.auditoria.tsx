
import { createFileRoute } from "@tanstack/react-router";

import { EncabezadoPagina } from "@/componentes/Bloques";
import { useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";

export const Route = createFileRoute("/admin/auditoria")({
  head: () => cabecera("Auditoría", "Historial de actividades del sistema."),
  component: PantallaAuditoria,
});

// Pantalla donde el administrador podrá consultar las actividades registradas.
function PantallaAuditoria() {
  const { datos } = useDatos();

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Auditoría"
        descripcion="Consulta las actividades realizadas por los usuarios del sistema."
      />

      <div className="tarjeta p-5">
        <p className="text-sm text-muted-foreground">
          Registros de actividad
        </p>

        <p className="mt-2 text-3xl font-bold">
          {datos.auditoria.length}
        </p>
      </div>
    </div>
  );
}
