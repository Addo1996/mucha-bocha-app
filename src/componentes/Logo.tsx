import { cn } from "@/lib/utils";

// Logotipo de ReservaGol: un balón dentro de un cuadro verde y el nombre de la marca.
// "claro" se usa sobre fondos oscuros (menú lateral e imagen de portada).
export function Logo({ claro = false, className }: { claro?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <circle cx="32" cy="32" r="19" className="fill-card stroke-secondary" strokeWidth="3.5" />
        <path d="M32 22.5l9 6.6-3.4 10.6H26.4L23 29.1z" className="fill-secondary" />
        <path
          d="M32 22.5V13M41 29.1l9-3M37.6 39.7l5.6 7.6M26.4 39.7l-5.6 7.6M23 29.1l-9-3"
          className="stroke-secondary"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={cn(
          "font-display text-2xl font-extrabold uppercase leading-none tracking-wide",
          claro ? "text-sidebar-foreground" : "text-foreground",
        )}
      >
        Reserva<span className="text-primary">Gol</span>
      </span>
    </span>
  );
}
