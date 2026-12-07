import { cn } from "@/lib/utils";

type Tono = "exito" | "aviso" | "peligro" | "neutro";

// Texto y color de cada estado que usa la aplicación (reservas, pagos, pedidos y stock).
const ESTADOS: Record<string, { etiqueta: string; tono: Tono }> = {
  pendiente: { etiqueta: "Pendiente", tono: "aviso" },
  confirmada: { etiqueta: "Confirmada", tono: "exito" },
  completada: { etiqueta: "Completada", tono: "neutro" },
  cancelada: { etiqueta: "Cancelada", tono: "peligro" },
  aprobado: { etiqueta: "Aprobado", tono: "exito" },
  rechazado: { etiqueta: "Rechazado", tono: "peligro" },
  pagado: { etiqueta: "Pagado", tono: "exito" },
  "por-pagar": { etiqueta: "Por pagar", tono: "aviso" },
  "en-revision": { etiqueta: "En revisión", tono: "aviso" },
  disponible: { etiqueta: "Disponible", tono: "exito" },
  "stock-bajo": { etiqueta: "Stock bajo", tono: "aviso" },
  agotado: { etiqueta: "Agotado", tono: "peligro" },
};

const CLASES: Record<Tono, string> = {
  exito: "bg-primary/15 text-accent-foreground",
  aviso: "bg-warning/25 text-warning-foreground",
  peligro: "bg-destructive/12 text-destructive",
  neutro: "bg-muted text-muted-foreground",
};

// Etiqueta de color reutilizable para mostrar un estado.
export function InsigniaEstado({ estado, className }: { estado: string; className?: string }) {
  const info = ESTADOS[estado] ?? { etiqueta: estado, tono: "neutro" as const };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        CLASES[info.tono],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {info.etiqueta}
    </span>
  );
}
