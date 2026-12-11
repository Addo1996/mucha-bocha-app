
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Clock } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { Selector } from "@/componentes/admin/Selector";
import { useAccion, useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { claveFecha, rangoHora } from "@/lib/formato";
import { cn } from "@/lib/utils";
import {
  agregarHorario,
  alternarHorario,
  alternarBloqueo,
  estadoHorario,
} from "@/servicios/reservas";
import { registrarAuditoria } from "@/servicios/auditoria";

export const Route = createFileRoute("/operador/horarios")({
  head: () =>
    cabecera(
      "Gestión de horarios",
      "Consulta y administra la disponibilidad de las canchas.",
    ),
  component: HorariosOperador,
});

// Gestión de disponibilidad de las canchas para el operador.
function HorariosOperador() {
  const { datos, usuario } = useDatos();
  const accion = useAccion();

  const [canchaId, setCanchaId] = useState(datos.canchas[0]?.id ?? "");
  const [fecha, setFecha] = useState(claveFecha(new Date()));
  const [nuevaHora, setNuevaHora] = useState("");

  function crear(e: FormEvent) {
    e.preventDefault();

    const resultado = accion((d) => {
      const cambio = agregarHorario(d, nuevaHora);

      if (!cambio.ok) return cambio;

      const auditados = registrarAuditoria(cambio.datos, {
        usuarioId: usuario?.id ?? "desconocido",
        nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
        accion: "crear",
        modulo: "Horarios",
        descripcion: `Agregó el horario ${nuevaHora}.`,
      });

      return {
        ...cambio,
        datos: auditados,
      };
    }, "Horario creado.");

    if (resultado.ok) setNuevaHora("");
  }

  function cambiarDisponibilidad(hora: string) {
    accion((d) => {
      const resultado = alternarBloqueo(d, canchaId, fecha, hora);

      if (!resultado.ok) return resultado;

      const auditados = registrarAuditoria(resultado.datos, {
        usuarioId: usuario?.id ?? "desconocido",
        nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
        accion: "editar",
        modulo: "Horarios",
        descripcion: `Modificó la disponibilidad de la cancha para el ${fecha}, horario ${hora}.`,
      });

      return {
        ...resultado,
        datos: auditados,
      };
    }, "Disponibilidad actualizada.");
  }

  function cambiarHorario(horarioId: string, hora: string) {
    accion((d) => {
      const resultado = alternarHorario(d, horarioId);

      if (!resultado.ok) return resultado;

      const auditados = registrarAuditoria(resultado.datos, {
        usuarioId: usuario?.id ?? "desconocido",
        nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
        accion: "editar",
        modulo: "Horarios",
        descripcion: `Cambió el estado general del horario ${hora}.`,
      });

      return {
        ...resultado,
        datos: auditados,
      };
    }, "Horario actualizado.");
  }

  return (
    <div className="space-y-8">
      <EncabezadoPagina
        titulo="Gestión de horarios"
        descripcion="Administra la disponibilidad de las canchas."
      />

      <section>
        <h2 className="mb-4 text-2xl font-bold uppercase">
          Disponibilidad por fecha
        </h2>

        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <Selector
            id="cancha-operador"
            etiqueta="Cancha"
            value={canchaId}
            onChange={(e) => setCanchaId(e.target.value)}
          >
            {datos.canchas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </Selector>

          <Campo
            id="fecha-operador"
            etiqueta="Fecha"
            type="date"
            value={fecha}
            required
            onChange={(e) => {
              if (e.target.value) setFecha(e.target.value);
            }}
          />
        </div>

        {!canchaId || datos.horarios.length === 0 ? (
          <EstadoVacio
            icono={Clock}
            titulo="Sin horarios disponibles"
            descripcion="No hay canchas u horarios registrados."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {datos.horarios.map((h) => {
              const estado = estadoHorario(
                datos,
                canchaId,
                fecha,
                h.hora,
                new Date(),
              );

              const pasado =
                new Date(`${fecha}T${h.hora}:00`) <= new Date();

              return (
                <Button
                  key={h.id}
                  variant="outline"
                  disabled={
                    estado === "reservado" || !h.activo || pasado
                  }
                  onClick={() => cambiarDisponibilidad(h.hora)}
                  className={cn(
                    "h-20 flex-col whitespace-normal border-2 disabled:opacity-100",
                    estado === "disponible"
                      ? "border-primary/50 bg-primary/12 text-accent-foreground hover:bg-primary/25"
                      : estado === "reservado"
                        ? "border-destructive/40 bg-destructive/12 text-destructive"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  <span className="text-base font-bold">
                    {rangoHora(h.hora)}
                  </span>
                  <span className="text-xs">
                    {estado === "disponible"
                      ? "Disponible"
                      : estado === "reservado"
                        ? "Reservado"
                        : "No disponible"}
                  </span>
                </Button>
              );
            })}
          </div>
        )}
      </section>

      <section className="border-t pt-6">
        <h2 className="mb-4 text-2xl font-bold uppercase">
          Horarios generales
        </h2>

        <form
          onSubmit={crear}
          className="mb-5 flex flex-wrap items-end gap-3"
        >
          <Campo
            etiqueta="Nuevo horario"
            id="nueva-hora-operador"
            type="time"
            required
            value={nuevaHora}
            onChange={(e) => setNuevaHora(e.target.value)}
          />

          <Button type="submit">
            <Plus />
            Agregar horario
          </Button>
        </form>

        <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {datos.horarios.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between border-b py-3"
            >
              <label
                htmlFor={`activo-operador-${h.id}`}
                className="font-semibold"
              >
                {rangoHora(h.hora)}
              </label>

              <Switch
                id={`activo-operador-${h.id}`}
                checked={h.activo}
                onCheckedChange={() =>
                  cambiarHorario(h.id, h.hora)
                }
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
