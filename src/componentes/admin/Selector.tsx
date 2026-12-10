import type { ComponentProps } from "react";
import { Label } from "@/components/ui/label";

// Selector con etiqueta visible para los filtros y formularios administrativos.
export function Selector({
  etiqueta,
  id,
  children,
  ...propiedades
}: ComponentProps<"select"> & { etiqueta: string; id: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <select
        id={id}
        {...propiedades}
        className="h-10 w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {children}
      </select>
    </div>
  );
}
