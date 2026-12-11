
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina } from "@/componentes/Bloques";
import {
  useAccion,
  useDatos,
  useUsuarioActual,
} from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { fallo, exito } from "@/servicios/resultado";
import type {
  RegistroAuditoria,
  TipoAccionAuditoria,
} from "@/tipos";

export const Route = createFileRoute("/admin/auditoria")({
  head: () => cabecera("Auditoría", "Historial de actividades del sistema."),
  component: PantallaAuditoria,
});

// Traduce las acciones del sistema a nombres fáciles de comprender.
const etiquetasAccion: Record<TipoAccionAuditoria, string> = {
  inicio_sesion: "Inicio de sesión",
  cierre_sesion: "Cierre de sesión",
  crear: "Creación",
  editar: "Edición",
  eliminar: "Eliminación",
  cancelar: "Cancelación",
  ajustar_stock: "Ajuste de stock",
  aprobar: "Aprobación",
  rechazar: "Rechazo",
};

// Pantalla donde el administrador puede consultar las actividades registradas.
function PantallaAuditoria() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();

  // Estados de los filtros de búsqueda.
  const [filtroUsuario, setFiltroUsuario] = useState("todos");
  const [filtroModulo, setFiltroModulo] = useState("todos");
  const [filtroAccion, setFiltroAccion] = useState("todos");

  // Carga registros de demostración sin duplicar los existentes.
  function cargarDatosDemo() {
    accion((d) => {
      // Comprueba si ya se cargaron los registros de demostración.
      const yaExisten = d.auditoria.some((registro) =>
        registro.id.startsWith("demo-aud-"),
      );

      if (yaExisten) {
        return fallo("Los datos de demostración ya fueron cargados.");
      }

      // Busca un cliente registrado para utilizarlo en los ejemplos.
      const clienteDemo = d.usuarios.find((u) => u.rol === "cliente");

      // Fecha actual utilizada como referencia para los ejemplos.
      const ahora = new Date();

      // Actividades ficticias que se mostrarán en la presentación.
      const ejemplos: {
        usuarioId: string;
        nombreUsuario: string;
        accion: TipoAccionAuditoria;
        modulo: string;
        descripcion: string;
        diasAtras: number;
      }[] = [
        {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "crear",
          modulo: "Productos",
          descripcion: "Registró el producto Balón profesional.",
          diasAtras: 0,
        },
        {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "editar",
          modulo: "Productos",
          descripcion: "Actualizó el precio de un producto.",
          diasAtras: 0,
        },
        {
          usuarioId: clienteDemo?.id ?? usuario.id,
          nombreUsuario: clienteDemo?.nombre ?? usuario.nombre,
          accion: "crear",
          modulo: "Reservas",
          descripcion: "Registró una nueva reserva de cancha.",
          diasAtras: 1,
        },
        {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "aprobar",
          modulo: "Pagos",
          descripcion: "Aprobó un pago de reserva.",
          diasAtras: 1,
        },
        {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "ajustar_stock",
          modulo: "Inventario",
          descripcion: "Ajustó el inventario de un producto.",
          diasAtras: 2,
        },
        {
          usuarioId: clienteDemo?.id ?? usuario.id,
          nombreUsuario: clienteDemo?.nombre ?? usuario.nombre,
          accion: "crear",
          modulo: "Ventas",
          descripcion: "Registró un pedido en la tienda.",
          diasAtras: 2,
        },
        {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "cancelar",
          modulo: "Reservas",
          descripcion: "Canceló una reserva de demostración.",
          diasAtras: 3,
        },
        {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "rechazar",
          modulo: "Pagos",
          descripcion: "Rechazó un pago de demostración.",
          diasAtras: 3,
        },
      ];

      // Construye los registros con fechas diferentes.
      const nuevosRegistros: RegistroAuditoria[] = ejemplos.map(
        (ejemplo, indice) => {
          const fecha = new Date(ahora);
          fecha.setDate(fecha.getDate() - ejemplo.diasAtras);

          return {
            id: `demo-aud-${indice + 1}`,
            usuarioId: ejemplo.usuarioId,
            nombreUsuario: ejemplo.nombreUsuario,
            accion: ejemplo.accion,
            modulo: ejemplo.modulo,
            descripcion: ejemplo.descripcion,
            fecha: fecha.toISOString(),
          };
        },
      );

      // Conserva los registros reales y agrega los ejemplos.
      return exito(
        {
          ...d,
          auditoria: [...nuevosRegistros, ...d.auditoria],
        },
        null,
      );
    }, "Datos de demostración cargados correctamente.");
  }

  // Obtiene las opciones disponibles a partir de los registros existentes.
  const usuarios = useMemo(
    () =>
      [...new Set(datos.auditoria.map((registro) => registro.nombreUsuario))].sort(),
    [datos.auditoria],
  );

  const modulos = useMemo(
    () =>
      [...new Set(datos.auditoria.map((registro) => registro.modulo))].sort(),
    [datos.auditoria],
  );

  // Aplica los filtros y ordena los registros desde el más reciente.
  const registrosFiltrados = useMemo(() => {
    return [...datos.auditoria]
      .filter((registro) => {
        const coincideUsuario =
          filtroUsuario === "todos" || registro.nombreUsuario === filtroUsuario;

        const coincideModulo =
          filtroModulo === "todos" || registro.modulo === filtroModulo;

        const coincideAccion =
          filtroAccion === "todos" || registro.accion === filtroAccion;

        return coincideUsuario && coincideModulo && coincideAccion;
      })
      .sort(
        (a, b) =>
          new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
      );
  }, [datos.auditoria, filtroUsuario, filtroModulo, filtroAccion]);

  // Presenta la fecha y hora en el formato local.
  function formatearFecha(fecha: string) {
    return new Intl.DateTimeFormat("es-EC", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(fecha));
  }

  // Limpia todos los filtros seleccionados.
  function limpiarFiltros() {
    setFiltroUsuario("todos");
    setFiltroModulo("todos");
    setFiltroAccion("todos");
  }

  const tieneDatosDemo = datos.auditoria.some((registro) =>
    registro.id.startsWith("demo-aud-"),
  );

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Auditoría"
        descripcion="Consulta las actividades realizadas por los usuarios del sistema."
      />

      {/* Resumen de los registros disponibles. */}
      <div className="tarjeta flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="text-sm text-muted-foreground">
            Total de actividades registradas
          </p>

          <p className="mt-2 text-3xl font-bold">
            {datos.auditoria.length}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={cargarDatosDemo}
            disabled={tieneDatosDemo}
          >
            {tieneDatosDemo
              ? "Datos de demostración cargados"
              : "Cargar datos de demostración"}
          </Button>
        </div>
      </div>

      {/* Filtros para localizar actividades específicas. */}
      <div className="tarjeta space-y-4 p-5">
        <div>
          <h2 className="text-lg font-bold">Filtros de auditoría</h2>
          <p className="text-sm text-muted-foreground">
            Selecciona los criterios para consultar los registros.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label htmlFor="filtro-usuario" className="text-sm font-semibold">
              Usuario
            </label>

            <select
              id="filtro-usuario"
              value={filtroUsuario}
              onChange={(evento) => setFiltroUsuario(evento.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="todos">Todos los usuarios</option>
              {usuarios.map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="filtro-modulo" className="text-sm font-semibold">
              Módulo
            </label>

            <select
              id="filtro-modulo"
              value={filtroModulo}
              onChange={(evento) => setFiltroModulo(evento.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="todos">Todos los módulos</option>
              {modulos.map((modulo) => (
                <option key={modulo} value={modulo}>
                  {modulo}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="filtro-accion" className="text-sm font-semibold">
              Tipo de acción
            </label>

            <select
              id="filtro-accion"
              value={filtroAccion}
              onChange={(evento) => setFiltroAccion(evento.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="todos">Todas las acciones</option>
              {(Object.keys(etiquetasAccion) as TipoAccionAuditoria[]).map(
                (tipo) => (
                  <option key={tipo} value={tipo}>
                    {etiquetasAccion[tipo]}
                  </option>
                ),
              )}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Resultados encontrados: {registrosFiltrados.length}
          </p>

          <button
            type="button"
            onClick={limpiarFiltros}
            className="text-sm font-semibold text-primary hover:underline"
          >
            Limpiar filtros
          </button>
        </div>
      </div>

      {/* Tabla con el historial de actividades. */}
      <div className="tarjeta overflow-hidden">
        <div className="border-b p-5">
          <h2 className="text-lg font-bold">Historial de actividades</h2>
          <p className="text-sm text-muted-foreground">
            Detalle de las operaciones realizadas en el sistema.
          </p>
        </div>

        {registrosFiltrados.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-semibold">No hay registros para mostrar.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Carga los datos de demostración o realiza una operación en el sistema.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">
                    Fecha
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">
                    Usuario
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">
                    Acción
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">
                    Módulo
                  </th>
                  <th className="min-w-64 px-4 py-3 font-semibold">
                    Descripción
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {registrosFiltrados.map((registro) => (
                  <tr key={registro.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatearFecha(registro.fecha)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {registro.nombreUsuario}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {etiquetasAccion[registro.accion]}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {registro.modulo}
                    </td>

                    <td className="px-4 py-3 text-muted-foreground">
                      {registro.descripcion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
