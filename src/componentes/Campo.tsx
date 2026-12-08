import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Campo de formulario: etiqueta visible unida a su caja de texto.
export function Campo({
  etiqueta,
  id,
  ...propiedades
}: { etiqueta: string; id: string } & ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Input id={id} {...propiedades} />
    </div>
  );
}
