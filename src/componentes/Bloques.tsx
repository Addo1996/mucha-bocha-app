import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Título de cada pantalla con una descripción y, opcionalmente, botones de acción.
export function EncabezadoPagina({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold uppercase leading-tight sm:text-4xl">{titulo}</h1>
        {descripcion ? <p className="mt-1 text-muted-foreground">{descripcion}</p> : null}
      </div>
      {children ? <div className="flex shrink-0 flex-wrap gap-2">{children}</div> : null}
    </header>
  );
}

// Tarjeta con un número destacado para los paneles de estadísticas.
export function TarjetaEstadistica({
  titulo,
  valor,
  icono: Icono,
  detalle,
  alerta = false,
}: {
  titulo: string;
  valor: string | number;
  icono: LucideIcon;
  detalle?: string;
  alerta?: boolean;
}) {
  return (
    <div className="tarjeta tarjeta-interactiva p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{titulo}</p>
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            alerta ? "bg-warning/25 text-warning-foreground" : "bg-primary/15 text-accent-foreground",
          )}
        >
          <Icono className="size-5" />
        </span>
      </div>
      <p className="mt-2 font-display text-4xl font-bold leading-none">{valor}</p>
      {detalle ? <p className="mt-2 text-xs text-muted-foreground">{detalle}</p> : null}
    </div>
  );
}

// Mensaje para listas sin elementos, con una acción sugerida.
export function EstadoVacio({
  icono: Icono,
  titulo,
  descripcion,
  children,
}: {
  icono: LucideIcon;
  titulo: string;
  descripcion: string;
  children?: ReactNode;
}) {
  return (
    <div className="tarjeta flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
        <Icono className="size-7" />
      </span>
      <h2 className="mt-4 text-2xl font-bold">{titulo}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{descripcion}</p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

// Fila "etiqueta: valor" que se usa en los resúmenes de reservas, compras y pagos.
export function FilaDato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-muted-foreground">{etiqueta}</span>
      <span className="min-w-0 text-right font-semibold">{children}</span>
    </div>
  );
}
