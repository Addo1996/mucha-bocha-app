import { createFileRoute } from "@tanstack/react-router";
import { Plus, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { EncabezadoPagina } from "@/componentes/Bloques";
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
  actualizarPrecioCancha,
  estadoHorario,
} from "@/servicios/reservas";

export const Route = createFileRoute("/admin/horarios")({
  head: () =>
    cabecera(
      "Gestión de horarios",
      "Crea horarios, gestiona disponibilidad y edita las tarifas de demostración.",
    ),
  component: HorariosAdmin,
});

// Disponibilidad por cancha y día; las horas ocupadas no pueden bloquearse.
function HorariosAdmin() {
  const { datos } = useDatos();
  const accion = useAccion();
  const [canchaId, setCanchaId] = useState(datos.canchas[0]?.id ?? "");
  const [fecha, setFecha] = useState(claveFecha(new Date()));
  const [nuevaHora, setNuevaHora] = useState("");
  function crear(e: FormEvent) {
    e.preventDefault();
    const r = accion((d) => agregarHorario(d, nuevaHora), "Horario creado.");
    if (r.ok) setNuevaHora("");
  }
  return (
    <div className="space-y-8">
      <EncabezadoPagina
        titulo="Gestión de horarios"
        descripcion="Disponibilidad de las canchas y tarifas de demostración."
      />
      <section>
        <h2 className="mb-4 text-2xl font-bold uppercase">Disponibilidad por fecha</h2>
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <Selector
            id="cancha-admin"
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
            id="dia-admin"
            etiqueta="Fecha"
            type="date"
            value={fecha}
            required
            onChange={(e) => {
              if (e.target.value) setFecha(e.target.value);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {datos.horarios.map((h) => {
            const estado = estadoHorario(datos, canchaId, fecha, h.hora, new Date());
            const pasado = new Date(`${fecha}T${h.hora}:00`) <= new Date();
            return (
              <Button
                key={h.id}
                variant="outline"
                disabled={estado === "reservado" || !h.activo || pasado}
                onClick={() =>
                  accion(
                    (d) => alternarBloqueo(d, canchaId, fecha, h.hora),
                    "Disponibilidad actualizada.",
                  )
                }
                className={cn(
                  "h-20 flex-col whitespace-normal border-2 disabled:opacity-100",
                  estado === "disponible"
                    ? "border-primary/50 bg-primary/12 text-accent-foreground hover:bg-primary/25"
                    : estado === "reservado"
                      ? "border-destructive/40 bg-destructive/12 text-destructive"
                      : "bg-muted text-muted-foreground",
                )}
              >
                <span className="text-base font-bold">{rangoHora(h.hora)}</span>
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
      </section>
      <section className="border-t pt-6">
        <h2 className="mb-4 text-2xl font-bold uppercase">Horarios generales</h2>
        <form onSubmit={crear} className="mb-5 flex flex-wrap items-end gap-3">
          <Campo
            etiqueta="Nuevo horario"
            id="nueva-hora"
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
            <div key={h.id} className="flex items-center justify-between border-b py-3">
              <label htmlFor={`activo-${h.id}`} className="font-semibold">
                {rangoHora(h.hora)}
              </label>
              <Switch
                id={`activo-${h.id}`}
                checked={h.activo}
                onCheckedChange={() =>
                  accion((d) => alternarHorario(d, h.id), "Horario actualizado.")
                }
              />
            </div>
          ))}
        </div>
      </section>
      <section className="border-t pt-6">
        <h2 className="mb-4 text-2xl font-bold uppercase">Tarifas por hora · USD</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {datos.canchas.map((c) => (
            <form
              key={c.id}
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const valores = new FormData(e.currentTarget);
                accion(
                  (d) => actualizarPrecioCancha(d, c.id, Number(valores.get("precio"))),
                  "Tarifa actualizada.",
                );
              }}
            >
              <h3 className="text-lg font-bold">{c.nombre}</h3>
              <Campo
                id={`precio-${c.id}`}
                etiqueta="Precio de demostración"
                name="precio"
                type="number"
                min="0.01"
                step="0.01"
                required
                defaultValue={c.precioHora}
              />
              <Button type="submit" variant="outline">
                <Save />
                Guardar tarifa
              </Button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
