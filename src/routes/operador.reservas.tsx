
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Eye, Pencil, Plus } from "lucide-react";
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
  crearReserva,
  crearReservaPresencial,
  estadoHorario,
  modificarReserva,
} from "@/servicios/reservas";
import { registrarAuditoria } from "@/servicios/auditoria";
import { registrarPagoPresencial } from "@/servicios/pagos";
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

// Obtiene la fecha local en formato yyyy-MM-dd.
function obtenerFechaActual(): string {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

// Gestión de reservas disponible para el operador.
function ReservasOperador() {
  const { datos, usuario } = useDatos();
  const accion = useAccion();

  const [busqueda, setBusqueda] = useState("");
  const [fecha, setFecha] = useState("");
  const [estado, setEstado] = useState("");
  const [pagoId, setPagoId] = useState<string | null>(null);

  // Datos para registrar el pago de un cliente presencial.
  const [pagoPresencialId, setPagoPresencialId] = useState<string | null>(null);
  const [metodoPresencial, setMetodoPresencial] = useState<
    "efectivo" | "transferencia"
  >("efectivo");
  const [comprobantePresencial, setComprobantePresencial] = useState("");
  const [nombreComprobante, setNombreComprobante] = useState("");

  const [reservaEditar, setReservaEditar] = useState<string | null>(null);
  const [nuevaFecha, setNuevaFecha] = useState("");
  const [nuevaHora, setNuevaHora] = useState("");

  // Datos para crear una reserva.
  const [crearAbierto, setCrearAbierto] = useState(false);
  const [tipoCliente, setTipoCliente] = useState<"registrado" | "presencial">(
    "registrado",
  );
  const [clienteNuevo, setClienteNuevo] = useState("");
  const [nombrePresencial, setNombrePresencial] = useState("");
  const [telefonoPresencial, setTelefonoPresencial] = useState("");
  const [correoPresencial, setCorreoPresencial] = useState("");
  const [canchaNueva, setCanchaNueva] = useState("");
  const [fechaNueva, setFechaNueva] = useState("");
  const [horaNueva, setHoraNueva] = useState("");

  const pago = datos.pagos.find((p) => p.id === pagoId);

  const clientes = datos.usuarios.filter((u) => u.rol === "cliente");

  const canchaSeleccionada = datos.canchas.find(
    (c) => c.id === canchaNueva,
  );

  // Los horarios se calculan nuevamente según la cancha y fecha seleccionadas.
  const horariosDisponibles =
    canchaNueva && fechaNueva
      ? datos.horarios.filter(
          (h) =>
            h.activo &&
            estadoHorario(
              datos,
              canchaNueva,
              fechaNueva,
              h.hora,
              new Date(),
            ) === "disponible",
        )
      : [];

  const reservas = datos.reservas
    .filter((r) => {
      const cliente = datos.usuarios.find((u) => u.id === r.usuarioId);
      const nombre = r.clienteNombre ?? cliente?.nombre ?? "";
      const telefono = r.clienteTelefono ?? cliente?.telefono ?? "";
      const correo = r.clienteCorreo ?? cliente?.correo ?? "";
      const textoBusqueda = busqueda.toLowerCase();

      return (
        (!fecha || r.fecha === fecha) &&
        (!estado || r.estado === estado) &&
        `${nombre} ${telefono} ${correo}`
          .toLowerCase()
          .includes(textoBusqueda)
      );
    })
    .sort((a, b) =>
      `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`),
    );

  const reservaSeleccionada = datos.reservas.find(
    (r) => r.id === reservaEditar,
  );

  function abrirNuevaReserva() {
    setTipoCliente("registrado");
    setClienteNuevo("");
    setNombrePresencial("");
    setTelefonoPresencial("");
    setCorreoPresencial("");
    setCanchaNueva("");
    setFechaNueva("");
    setHoraNueva("");
    setCrearAbierto(true);
  }

  function guardarNuevaReserva() {
    if (!canchaNueva || !fechaNueva || !horaNueva) return;

    if (
      tipoCliente === "registrado" &&
      !clienteNuevo
    ) {
      return;
    }

    if (
      tipoCliente === "presencial" &&
      (!nombrePresencial.trim() || !telefonoPresencial.trim())
    ) {
      return;
    }

    const resultado = accion((d) => {
      const reservaCreada =
        tipoCliente === "registrado"
          ? crearReserva(
              d,
              {
                usuarioId: clienteNuevo,
                canchaId: canchaNueva,
                fecha: fechaNueva,
                hora: horaNueva,
              },
              new Date(),
            )
          : crearReservaPresencial(
              d,
              {
                clienteNombre: nombrePresencial,
                clienteTelefono: telefonoPresencial,
                clienteCorreo: correoPresencial,
                canchaId: canchaNueva,
                fecha: fechaNueva,
                hora: horaNueva,
              },
              new Date(),
            );

      if (!reservaCreada.ok) return reservaCreada;

      const clienteRegistrado =
        tipoCliente === "registrado"
          ? d.usuarios.find((u) => u.id === clienteNuevo)
          : null;

      const nombreCliente =
        tipoCliente === "registrado"
          ? clienteRegistrado?.nombre ?? "Cliente registrado"
          : nombrePresencial.trim();

      const cancha = d.canchas.find((c) => c.id === canchaNueva);

      const auditados = registrarAuditoria(reservaCreada.datos, {
        usuarioId: usuario?.id ?? "desconocido",
        nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
        accion: "crear",
        modulo: "Reservas",
        descripcion: `Registró una reserva para ${nombreCliente}${tipoCliente === "presencial" ? " (cliente presencial)" : ""} en ${cancha?.nombre ?? "una cancha"}, fecha ${fechaNueva} y horario ${horaNueva}.`,
      });

      return {
        ...reservaCreada,
        datos: auditados,
      };
    }, "Reserva registrada correctamente.");

    if (resultado.ok) {
      setCrearAbierto(false);
      setTipoCliente("registrado");
      setClienteNuevo("");
      setNombrePresencial("");
      setTelefonoPresencial("");
      setCorreoPresencial("");
      setCanchaNueva("");
      setFechaNueva("");
      setHoraNueva("");
    }
  }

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

  // Abre el formulario para registrar el pago presencial.
  function abrirPagoPresencial(id: string) {
    setPagoPresencialId(id);
    setMetodoPresencial("efectivo");
    setComprobantePresencial("");
    setNombreComprobante("");
  }

  // Registra el pago y confirma directamente la reserva presencial.
  function guardarPagoPresencial() {
    if (!pagoPresencialId) return;

    if (
      metodoPresencial === "transferencia" &&
      !comprobantePresencial
    ) {
      return;
    }

    const resultado = accion((d) => {
      const pagoActual = d.pagos.find(
        (p) => p.id === pagoPresencialId,
      );

      const registro = registrarPagoPresencial(
        d,
        pagoPresencialId,
        {
          metodo: metodoPresencial,
          comprobante:
            metodoPresencial === "transferencia"
              ? comprobantePresencial
              : null,
          comprobanteNombre:
            metodoPresencial === "transferencia"
              ? nombreComprobante
              : null,
        },
        new Date(),
      );

      if (!registro.ok) return registro;

      const auditados = registrarAuditoria(registro.datos, {
        usuarioId: usuario?.id ?? "desconocido",
        nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
        accion: "aprobar",
        modulo: "Pagos",
        descripcion: `Registró y aprobó un pago presencial mediante ${metodoPresencial} para la reserva asociada al pago ${pagoActual?.id ?? pagoPresencialId}.`,
      });

      return {
        ...registro,
        datos: auditados,
      };
    }, "Pago registrado correctamente. La reserva ha sido confirmada.");

    if (resultado.ok) {
      setPagoPresencialId(null);
      setMetodoPresencial("efectivo");
      setComprobantePresencial("");
      setNombreComprobante("");
    }
  }

  return (
    <div>
      <EncabezadoPagina
        titulo="Gestión de reservas"
        descripcion={`${reservas.length} reservas encontradas`}
      />

      <div className="mb-6 flex justify-end">
        <Button onClick={abrirNuevaReserva}>
          <Plus />
          Nueva reserva
        </Button>
      </div>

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

            const nombreCliente =
              r.clienteNombre ?? cliente?.nombre ?? "Cliente";

            const correoCliente =
              r.clienteCorreo ?? cliente?.correo ?? "Sin correo";

            const telefonoCliente =
              r.clienteTelefono ?? cliente?.telefono ?? "Sin teléfono";

            return (
              <article key={r.id} className="tarjeta p-5">
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    {nombreCliente}
                  </h2>
                  <InsigniaEstado estado={r.estado} />
                </div>

                <p className="mt-1 break-words text-sm text-muted-foreground">
                  {correoCliente} · {telefonoCliente}
                </p>

                {r.usuarioId === null ? (
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    Cliente presencial
                  </p>
                ) : null}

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
                  {r.usuarioId === null &&
                  r.estado === "pendiente" &&
                  datos.pagos.some(
                    (p) => p.id === r.pagoId && p.estado === "pendiente",
                  ) ? (
                    <Button
                      onClick={() => abrirPagoPresencial(r.pagoId)}
                    >
                      Registrar pago
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Formulario para crear una reserva. */}
      <Dialog
        open={crearAbierto}
        onOpenChange={setCrearAbierto}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva reserva</DialogTitle>
            <DialogDescription>
              Registra una reserva para un cliente registrado o presencial.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Selector
              id="tipo-cliente-nueva-reserva"
              etiqueta="Tipo de cliente"
              value={tipoCliente}
              onChange={(e) => {
                setTipoCliente(
                  e.target.value as "registrado" | "presencial",
                );
                setClienteNuevo("");
                setNombrePresencial("");
                setTelefonoPresencial("");
                setCorreoPresencial("");
              }}
            >
              <option value="registrado">Cliente registrado</option>
              <option value="presencial">Cliente presencial</option>
            </Selector>

            {tipoCliente === "registrado" ? (
              <Selector
                id="cliente-nueva-reserva"
                etiqueta="Seleccionar cliente"
                value={clienteNuevo}
                onChange={(e) => setClienteNuevo(e.target.value)}
              >
                <option value="">Selecciona un cliente</option>
                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nombre} - {cliente.correo}
                  </option>
                ))}
              </Selector>
            ) : (
              <>
                <Campo
                  id="nombre-cliente-presencial"
                  etiqueta="Nombre completo"
                  placeholder="Nombre del cliente"
                  required
                  value={nombrePresencial}
                  onChange={(e) => setNombrePresencial(e.target.value)}
                />

                <Campo
                  id="telefono-cliente-presencial"
                  etiqueta="Teléfono"
                  type="tel"
                  placeholder="Número de teléfono"
                  required
                  value={telefonoPresencial}
                  onChange={(e) => setTelefonoPresencial(e.target.value)}
                />

                <Campo
                  id="correo-cliente-presencial"
                  etiqueta="Correo electrónico (opcional)"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={correoPresencial}
                  onChange={(e) => setCorreoPresencial(e.target.value)}
                />
              </>
            )}

            <Selector
              id="cancha-nueva-reserva"
              etiqueta="Seleccionar cancha"
              value={canchaNueva}
              onChange={(e) => {
                setCanchaNueva(e.target.value);
                setHoraNueva("");
              }}
            >
              <option value="">Selecciona una cancha</option>
              {datos.canchas.map((cancha) => (
                <option key={cancha.id} value={cancha.id}>
                  {cancha.nombre}
                </option>
              ))}
            </Selector>

            <Campo
              id="fecha-nueva-reserva"
              etiqueta="Fecha de reserva"
              type="date"
              min={obtenerFechaActual()}
              value={fechaNueva}
              onChange={(e) => {
                setFechaNueva(e.target.value);
                setHoraNueva("");
              }}
            />

            <Selector
              id="horario-nueva-reserva"
              etiqueta="Horario disponible"
              value={horaNueva}
              disabled={
                !canchaNueva ||
                !fechaNueva ||
                horariosDisponibles.length === 0
              }
              onChange={(e) => setHoraNueva(e.target.value)}
            >
              <option value="">
                {!canchaNueva || !fechaNueva
                  ? "Selecciona cancha y fecha primero"
                  : horariosDisponibles.length === 0
                    ? "No hay horarios disponibles"
                    : "Selecciona un horario"}
              </option>

              {horariosDisponibles.map((horario) => (
                <option key={horario.id} value={horario.hora}>
                  {rangoHora(horario.hora)}
                </option>
              ))}
            </Selector>

            {canchaSeleccionada ? (
              <div className="rounded-lg border bg-muted/40 p-4">
                <p className="text-sm text-muted-foreground">
                  Precio por hora
                </p>
                <p className="text-xl font-bold">
                  {formatearMoneda(
                    canchaSeleccionada.precioHora,
                    datos.configuracion.moneda,
                  )}
                </p>
              </div>
            ) : null}

            {tipoCliente === "registrado" && clientes.length === 0 ? (
              <p className="text-sm text-destructive">
                No existen clientes registrados. Puedes cambiar a cliente presencial.
              </p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setCrearAbierto(false)}
              >
                Cancelar
              </Button>

              <Button
                onClick={guardarNuevaReserva}
                disabled={
                  !canchaNueva ||
                  !fechaNueva ||
                  !horaNueva ||
                  (tipoCliente === "registrado" && !clienteNuevo) ||
                  (tipoCliente === "presencial" &&
                    (!nombrePresencial.trim() ||
                      !telefonoPresencial.trim()))
                }
              >
                Registrar reserva
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Formulario para modificar una reserva. */}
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
                min={obtenerFechaActual()}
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

      {/* Consulta del pago asociado a la reserva. */}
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

      {/* Registro directo del pago de un cliente presencial. */}
      <Dialog
        open={pagoPresencialId !== null}
        onOpenChange={(abierto) => {
          if (!abierto) {
            setPagoPresencialId(null);
            setMetodoPresencial("efectivo");
            setComprobantePresencial("");
            setNombreComprobante("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar pago presencial</DialogTitle>
            <DialogDescription>
              Selecciona el método de pago. Al guardar, el pago quedará
              aprobado y la reserva será confirmada.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Selector
              id="metodo-pago-presencial"
              etiqueta="Método de pago"
              value={metodoPresencial}
              onChange={(e) => {
                setMetodoPresencial(
                  e.target.value as "efectivo" | "transferencia",
                );
                setComprobantePresencial("");
                setNombreComprobante("");
              }}
            >
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia bancaria</option>
            </Selector>

            {metodoPresencial === "transferencia" ? (
              <div className="space-y-2">
                <label
                  htmlFor="comprobante-pago-presencial"
                  className="text-sm font-medium"
                >
                  Comprobante de transferencia
                </label>

                <input
                  id="comprobante-pago-presencial"
                  type="file"
                  accept="image/*,.pdf"
                  className="w-full rounded-md border p-2 text-sm"
                  onChange={(e) => {
                    const archivo = e.target.files?.[0];

                    if (!archivo) {
                      setComprobantePresencial("");
                      setNombreComprobante("");
                      return;
                    }

                    const lector = new FileReader();

                    lector.onload = () => {
                      setComprobantePresencial(
                        String(lector.result ?? ""),
                      );
                      setNombreComprobante(archivo.name);
                    };

                    lector.onerror = () => {
                      setComprobantePresencial("");
                      setNombreComprobante("");
                    };

                    lector.readAsDataURL(archivo);
                  }}
                />

                {nombreComprobante ? (
                  <p className="text-sm text-muted-foreground">
                    Archivo seleccionado: {nombreComprobante}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Selecciona una imagen o un archivo PDF como comprobante.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-lg border bg-muted/40 p-3">
                <p className="text-sm text-muted-foreground">
                  El pago en efectivo no requiere comprobante.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setPagoPresencialId(null)}
              >
                Cancelar
              </Button>

              <Button
                onClick={guardarPagoPresencial}
                disabled={
                  metodoPresencial === "transferencia" &&
                  !comprobantePresencial
                }
              >
                Confirmar pago
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
