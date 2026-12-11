import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { es } from "react-day-picker/locale";


import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EncabezadoPagina, FilaDato } from "@/componentes/Bloques";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import {
  claveFecha,
  fechaDesdeClave,
  formatearFecha,
  formatearMoneda,
  rangoHora,
} from "@/lib/formato";
import { cn } from "@/lib/utils";
import { crearReserva, estadoHorario, type EstadoHorario } from "@/servicios/reservas";
import type { Pago, Reserva } from "@/tipos";
// Servicio encargado de registrar las actividades del sistema.
import { registrarAuditoria } from "@/servicios/auditoria";

export const Route = createFileRoute("/_cliente/reservar")({
  head: () => cabecera("Reservar cancha", "Elige cancha, fecha y horario para tu partido."),
  component: PantallaReservar,
});

// Colores de los horarios: verde = disponible, rojo = reservado, gris = no disponible.
export const CLASE_HORARIO: Record<EstadoHorario, string> = {
  disponible: "border-primary/60 bg-primary/12 text-accent-foreground hover:bg-primary/25",
  reservado: "border-destructive/40 bg-destructive/12 text-destructive",
  "no-disponible": "border-border bg-muted text-muted-foreground",
};
const TEXTO_HORARIO: Record<EstadoHorario, string> = {
  disponible: "Disponible",
  reservado: "Reservado",
  "no-disponible": "No disponible",
};

function PantallaReservar() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();
  const ahora = new Date();
  const moneda = datos.configuracion.moneda;

  const [canchaId, setCanchaId] = useState(datos.canchas[0]?.id ?? "");
  const [fecha, setFecha] = useState(claveFecha(ahora));
  const [hora, setHora] = useState<string | null>(null);
  const [confirmada, setConfirmada] = useState<{ reserva: Reserva; pago: Pago } | null>(null);

  const cancha = datos.canchas.find((c) => c.id === canchaId);
  // Si otro usuario toma el horario elegido, deja de estar seleccionado.
  const horaElegida =
    hora && estadoHorario(datos, canchaId, fecha, hora, ahora) === "disponible" ? hora : null;


  function confirmar() {
    if (!horaElegida) return;

    const resultado = accion((d) => {
      // Primero creamos la reserva con las validaciones existentes.
      const creada = crearReserva(
        d,
        { usuarioId: usuario.id, canchaId, fecha, hora: horaElegida },
        new Date(),
      );

      // Si la reserva falla, no registramos ninguna actividad.
      if (!creada.ok) return creada;

      // Identificamos la cancha seleccionada.
      const canchaNombre =
        d.canchas.find((c) => c.id === canchaId)?.nombre ?? "Cancha";

      // Registramos la actividad del usuario.
      const datosAuditados = registrarAuditoria(creada.datos, {
        usuarioId: usuario.id,
        nombreUsuario: usuario.nombre,
        accion: "crear",
        modulo: "Reservas",
        descripcion: `Registró una reserva en ${canchaNombre} para el ${fecha} a las ${horaElegida}.`,
      });

      // Conservamos el resultado de la reserva y agregamos la auditoría.
      return {
        ...creada,
        datos: datosAuditados,
      };
    });

    if (resultado.ok) {
      setConfirmada(resultado.valor);
      setHora(null);
    }
  }

  const canchaConfirmada = datos.canchas.find((c) => c.id === confirmada?.reserva.canchaId);

  return (
    <div>
      <EncabezadoPagina titulo="Reservar cancha" descripcion="Elige la cancha, la fecha y un horario disponible." />

      <h2 className="mb-3 text-xl font-bold uppercase">1. Elige una cancha</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {datos.canchas.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setCanchaId(c.id);
              setHora(null);
            }}
            aria-pressed={c.id === canchaId}
            className={cn(
              "tarjeta tarjeta-interactiva overflow-hidden text-left",
              c.id === canchaId ? "border-primary ring-3 ring-primary/40" : "",
            )}
          >
            <img src={c.imagen} alt={c.nombre} className="aspect-[4/3] w-full object-cover" />
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-xl font-bold uppercase leading-tight">{c.nombre}</p>
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
                  {c.tipo}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{c.descripcion}</p>
              <p className="mt-3 font-display text-2xl font-bold">
                {formatearMoneda(c.precioHora, moneda)}
                <span className="font-sans text-sm font-medium text-muted-foreground"> / hora</span>
              </p>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 text-xl font-bold uppercase">2. Elige la fecha</h2>
          <div className="tarjeta w-fit max-w-full overflow-x-auto p-2">
            <Calendar
              mode="single"
              locale={es}
              selected={fechaDesdeClave(fecha)}
              onSelect={(dia) => {
                if (!dia) return;
                setFecha(claveFecha(dia));
                setHora(null);
              }}
              disabled={{ before: ahora }}
              className="rounded-xl [--cell-size:2.5rem]"
            />
          </div>
        </section>

        <section className="min-w-0">
          <h2 className="mb-3 text-xl font-bold uppercase">3. Elige el horario</h2>
          <div className="tarjeta p-4 sm:p-5">
            <p className="font-semibold capitalize">{formatearFecha(fecha)}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-primary" /> Disponible</span>
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-destructive" /> Reservado</span>
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-muted-foreground/50" /> No disponible</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {datos.horarios.map((h) => {
                const estado = estadoHorario(datos, canchaId, fecha, h.hora, ahora);
                const elegido = horaElegida === h.hora;
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={estado !== "disponible"}
                    onClick={() => setHora(h.hora)}
                    aria-pressed={elegido}
                    className={cn(
                      "rounded-xl border-2 px-2 py-2.5 text-center transition-colors disabled:cursor-not-allowed",
                      CLASE_HORARIO[estado],
                      elegido ? "border-primary bg-primary text-primary-foreground hover:bg-primary" : "",
                    )}
                  >
                    <span className="block font-display text-lg font-bold leading-tight">{rangoHora(h.hora)}</span>
                    <span className="block text-xs font-medium">{elegido ? "Seleccionado" : TEXTO_HORARIO[estado]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resumen con el precio antes de confirmar */}
          <div className="tarjeta mt-4 p-4 sm:p-5">
            <h3 className="text-xl font-bold uppercase">Tu reserva</h3>
            <div className="mt-2 divide-y">
              <FilaDato etiqueta="Cancha">{cancha?.nombre ?? "Sin elegir"}</FilaDato>
              <FilaDato etiqueta="Fecha"><span className="capitalize">{formatearFecha(fecha)}</span></FilaDato>
              <FilaDato etiqueta="Horario">{horaElegida ? rangoHora(horaElegida) : "Elige un horario"}</FilaDato>
              <FilaDato etiqueta="Precio">
                <span className="font-display text-xl">{formatearMoneda(cancha?.precioHora ?? 0, moneda)}</span>
              </FilaDato>
            </div>
            <Button size="lg" className="mt-4 h-12 w-full text-base font-bold" disabled={!horaElegida} onClick={confirmar}>
              Confirmar reserva
            </Button>
          </div>
        </section>
      </div>

      {/* Resumen que se muestra al confirmar la reserva */}
      <Dialog open={confirmada !== null} onOpenChange={(abierto) => (abierto ? null : setConfirmada(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-2xl uppercase">
              <CheckCircle2 className="size-6 text-primary" /> Reserva registrada
            </DialogTitle>
            <DialogDescription>
              Tu horario quedó apartado. Realiza el pago para que el administrador la confirme.
            </DialogDescription>
          </DialogHeader>
          {confirmada ? (
            <div className="divide-y">
              <FilaDato etiqueta="Cliente">{usuario.nombre}</FilaDato>
              <FilaDato etiqueta="Fecha"><span className="capitalize">{formatearFecha(confirmada.reserva.fecha)}</span></FilaDato>
              <FilaDato etiqueta="Hora">{rangoHora(confirmada.reserva.hora)}</FilaDato>
              <FilaDato etiqueta="Cancha">{canchaConfirmada?.nombre ?? "Cancha"}</FilaDato>
              <FilaDato etiqueta="Precio">{formatearMoneda(confirmada.reserva.precio, moneda)}</FilaDato>
              <FilaDato etiqueta="Estado"><InsigniaEstado estado={confirmada.reserva.estado} /></FilaDato>
            </div>
          ) : null}
          <DialogFooter className="gap-2">
            <Button variant="outline" asChild>
              <Link to="/reservas">Ver mis reservas</Link>
            </Button>
            {confirmada ? (
              <Button asChild>
                <Link to="/pagar/$pagoId" params={{ pagoId: confirmada.pago.id }}>
                  Pagar ahora
                </Link>
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
