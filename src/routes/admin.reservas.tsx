import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Eye } from "lucide-react";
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
import { cambiarEstadoReserva } from "@/servicios/reservas";
// Servicio encargado de registrar las actividades del administrador.
import { registrarAuditoria } from "@/servicios/auditoria";
import type { EstadoReserva } from "@/tipos";

export const Route = createFileRoute("/admin/reservas")({
  head: () =>
    cabecera(
      "Gestión de reservas",
      "Consulta clientes, horarios, estados y pagos de todas las reservas.",
    ),
  component: ReservasAdmin,
});
const ESTADOS: EstadoReserva[] = ["pendiente", "confirmada", "completada", "cancelada"];

// Filtra las reservas y permite cambiar su estado o revisar su pago relacionado.
function ReservasAdmin() {
  // Obtenemos los datos y el usuario que realiza la operación.
  const { datos, usuario } = useDatos();
  const accion = useAccion();
  const [busqueda, setBusqueda] = useState("");
  const [fecha, setFecha] = useState("");
  const [estado, setEstado] = useState("");
  const [pagoId, setPagoId] = useState<string | null>(null);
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
    .sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
  return (
    <div>
      <EncabezadoPagina
        titulo="Gestión de reservas"
        descripcion={`${reservas.length} reservas encontradas`}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Campo
          id="buscar-cliente"
          etiqueta="Buscar cliente"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <Campo
          id="fecha-reserva"
          etiqueta="Fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
        <Selector
          id="estado-reserva"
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
            const cliente = datos.usuarios.find((u) => u.id === r.usuarioId);
            return (
              <article key={r.id} className="tarjeta p-5">
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="text-xl font-bold">{cliente?.nombre}</h2>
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
                  {formatearMoneda(r.precio, datos.configuracion.moneda)}
                </p>
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <div className="min-w-36 flex-1">
                    <Selector
                      id={`estado-${r.id}`}
                      etiqueta="Cambiar estado"
                      value={r.estado}

                      onChange={(e) => {
                        const siguiente = ESTADOS.find((s) => s === e.target.value);

                        if (siguiente) {
                          accion((d) => {
                            // Guardamos el estado anterior para identificar el cambio.
                            const reservaAnterior = d.reservas.find((reserva) => reserva.id === r.id);

                            // Ejecutamos el cambio de estado con las validaciones existentes.
                            const resultado = cambiarEstadoReserva(d, r.id, siguiente);

                            // Si no se realizó el cambio, no registramos una actividad.
                            if (!resultado.ok || !reservaAnterior || reservaAnterior.estado === siguiente) {
                              return resultado;
                            }

                            // Identificamos la acción realizada sobre la reserva.
                            const accionAuditoria =
                              siguiente === "cancelada" ? "cancelar" : "editar";

                            // Registramos el usuario responsable y el cambio realizado.
                            const datosAuditados = registrarAuditoria(resultado.datos, {
                              usuarioId: usuario?.id ?? "desconocido",
                              nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
                              accion: accionAuditoria,
                              modulo: "Reservas",
                              descripcion: `Cambió el estado de la reserva de "${reservaAnterior.estado}" a "${siguiente}".`,
                            });

                            // Conservamos las notificaciones y agregamos el registro de auditoría.
                            return {
                              ...resultado,
                              datos: datosAuditados,
                            };
                          }, "Estado actualizado.");
                        }
                      }}

                    >
                      {ESTADOS.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </Selector>
                  </div>
                  <Button variant="outline" onClick={() => setPagoId(r.pagoId)}>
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
        open={pagoId !== null}
        onOpenChange={(a) => {
          if (!a) setPagoId(null);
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
