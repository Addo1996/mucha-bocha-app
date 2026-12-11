
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/operador/")({
  component: PanelOperador,
});

function PanelOperador() {
  return (
    <section className="space-y-2">
      <h1 className="text-3xl font-bold">Panel del operador</h1>
      <p className="text-muted-foreground">
        Bienvenido al panel de gestión de Mucha-Bocha.
      </p>
    </section>
  );
}
