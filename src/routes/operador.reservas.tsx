
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Eye, Pencil } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { Selector } from "@/componentes/admin/Selector";
import { RevisionPago } from "@/componentes/admin/RevisionPago";
import { useAccion, useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearFecha, formatearMoneda, rangoHora } from "@/lib/formato";
import {
  cambiarEstadoReserva,
  modificarReserva,
} from "@/servicios/reservas";
import { registrarAuditoria } from "@/servicios/auditoria";
import type { EstadoReserva } from "@/tipos";

export const Route = createFileRoute("/operador/reservas")({
  head: () =>
    cabecera(
      "Gestión de reservas",
      "Consulta y gestiona las reservas de los clientes.",
    ),
  component: ReservasOperador,
});

const ESTADOS: EstadoReserva[] = [
  "pendiente",
  "confirmada",
  "completada",
  "cancelada",
];

// Gestión de reservas disponible para el operador.
function ReservasOperador() {
  const { datos, usuario } = useDatos();
  const accion = useAccion();

  const [busqueda, setBusqueda] = useState("");
  const [fecha, setFecha] = useState("");
  const [estado, setEstado] = useState("");
  const [pagoId, setPagoId] = useState<string | null>(null);

  const [reservaEditar, setReservaEditar] = useState<string | null>(null);
  const [nuevaFecha, setNuevaFecha] = useState("");
  const [nuevaHora, setNuevaHora] = useState("");

  const pago = datos.pagos.find((p) => p.id === pagoId);

  const reservas = datos.reservas
    .filter(
      (r) =>
        (!fecha || r.fecha === fecha) &&
        (!estado || r.estado === estado) &&
        (datos.usuarios.find((u) => u.id === r.usuarioId)?.nombre ?? "")
          .toLowerCase()
          .includes(busqueda.toLowerCase()),
    )
    .sort((a, b) =>
      `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`),
    );

  const reservaSeleccionada = datos.reservas.find(
    (r) => r.id === reservaEditar,
  );

  function abrirEdicion(reservaId: string) {
    const reserva = datos.reservas.find((r) => r.id === reservaId);
    if (!reserva) return;

    setReservaEditar(reserva.id);
    setNuevaFecha(reserva.fecha);
    setNuevaHora(reserva.hora);
  }

  function guardarEdicion() {
    if (!reservaEditar) return;

    const resultado = accion((d) => {
      const anterior = d.reservas.find((r) => r.id === reservaEditar);

      const cambio = modificarReserva(
        d,
        reservaEditar,
        { fecha: nuevaFecha, hora: nuevaHora },
      );

      if (
        !cambio.ok ||
        !anterior ||
        (anterior.fecha === nuevaFecha && anterior.hora === nuevaHora)
      ) {
        return cambio;
      }

      const auditados = registrarAuditoria(cambio.datos, {
        usuarioId: usuario?.id ?? "desconocido",
        nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
        accion: "editar",
        modulo: "Reservas",
        descripcion: `Modificó la reserva ${reservaEditar}: fecha ${anterior.fecha} y hora ${anterior.hora} a fecha ${nuevaFecha} y hora ${nuevaHora}.`,
      });

      return {
        ...cambio,
        datos: auditados,
      };
    }, "Reserva modificada correctamente.");

    if (resultado.ok) {
      setReservaEditar(null);
    }
  }

  return (
    <div>
      <EncabezadoPagina
        titulo="Gestión de reservas"
        descripcion={`${reservas.length} reservas encontradas`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Campo
          id="buscar-cliente-operador"
          etiqueta="Buscar cliente"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        <Campo
          id="fecha-reserva-operador"
          etiqueta="Fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />

        <Selector
          id="estado-reserva-operador"
          etiqueta="Estado"
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
        >
          <option value="">Todos</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {e.charAt(0).toUpperCase() + e.slice(1)}
            </option>
          ))}
        </Selector>
      </div>

      {reservas.length === 0 ? (
        <EstadoVacio
          icono={CalendarDays}
          titulo="Sin resultados"
          descripcion="No hay reservas con esos filtros."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {reservas.map((r) => {
            const cliente = datos.usuarios.find(
              (u) => u.id === r.usuarioId,
            );

            return (
              <article key={r.id} className="tarjeta p-5">
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    {cliente?.nombre ?? "Cliente"}
                  </h2>
                  <InsigniaEstado estado={r.estado} />
                </div>

                <p className="mt-1 break-words text-sm text-muted-foreground">
                  {cliente?.correo} · {cliente?.telefono}
                </p>

                <p className="mt-4 font-semibold">
                  {datos.canchas.find((c) => c.id === r.canchaId)?.nombre}
                </p>

                <p className="text-sm capitalize">
                  {formatearFecha(r.fecha)} · {rangoHora(r.hora)}
                </p>

                <p className="mt-2 font-bold">
                  {formatearMoneda(
                    r.precio,
                    datos.configuracion.moneda,
                  )}
                </p>

                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <div className="min-w-36 flex-1">
                    <Selector
                      id={`estado-operador-${r.id}`}
                      etiqueta="Cambiar estado"
                      value={r.estado}
                      onChange={(e) => {
                        const siguiente = ESTADOS.find(
                          (s) => s === e.target.value,
                        );

                        if (!siguiente) return;

                        accion((d) => {
                          const anterior = d.reservas.find(
                            (reserva) => reserva.id === r.id,
                          );

                          const resultado = cambiarEstadoReserva(
                            d,
                            r.id,
                            siguiente,
                          );

                          if (
                            !resultado.ok ||
                            !anterior ||
                            anterior.estado === siguiente
                          ) {
                            return resultado;
                          }

                          const auditados = registrarAuditoria(
                            resultado.datos,
                            {
                              usuarioId: usuario?.id ?? "desconocido",
                              nombreUsuario:
                                usuario?.nombre ?? "Usuario desconocido",
                              accion:
                                siguiente === "cancelada"
                                  ? "cancelar"
                                  : "editar",
                              modulo: "Reservas",
                              descripcion: `Cambió el estado de la reserva de "${anterior.estado}" a "${siguiente}".`,
                            },
                          );

                          return {
                            ...resultado,
                            datos: auditados,
                          };
                        }, "Estado actualizado.");
                      }}
                    >
                      {ESTADOS.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </Selector>
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => abrirEdicion(r.id)}
                    disabled={
                      r.estado === "cancelada" ||
                      r.estado === "completada"
                    }
                  >
                    <Pencil />
                    Modificar
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => setPagoId(r.pagoId)}
                  >
                    <Eye />
                    Revisar pago
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={reservaEditar !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setReservaEditar(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modificar reserva</DialogTitle>
            <DialogDescription>
              Selecciona una nueva fecha y un horario disponible para esta reserva.
            </DialogDescription>
          </DialogHeader>

          {reservaSeleccionada ? (
            <div className="space-y-4">
              <Campo
                id="nueva-fecha-reserva"
                etiqueta="Nueva fecha"
                type="date"
                required
                value={nuevaFecha}
                onChange={(e) => setNuevaFecha(e.target.value)}
              />

              <Selector
                id="nuevo-horario-reserva"
                etiqueta="Nuevo horario"
                value={nuevaHora}
                onChange={(e) => setNuevaHora(e.target.value)}
              >
                <option value="">Selecciona un horario</option>
                {datos.horarios
                  .filter((h) => h.activo)
                  .map((h) => (
                    <option key={h.id} value={h.hora}>
                      {rangoHora(h.hora)}
                    </option>
                  ))}
              </Selector>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setReservaEditar(null)}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={guardarEdicion}
                  disabled={!nuevaFecha || !nuevaHora}
                >
                  Guardar cambios
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={pagoId !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setPagoId(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pago de la reserva</DialogTitle>
            <DialogDescription>
              Revisa la información y el comprobante del cliente.
            </DialogDescription>
          </DialogHeader>
          {pago ? <RevisionPago pago={pago} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
