import { Link, useLocation, useNavigate, type LinkProps } from "@tanstack/react-router";
import { LogOut, Menu, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useDatos } from "@/contexto/DatosContexto";
import { cn } from "@/lib/utils";
import type { Rol } from "@/tipos";
import { Logo } from "./Logo";

export interface ElementoMenu {
  to: NonNullable<LinkProps["to"]>;
  etiqueta: string;
  icono: LucideIcon;
  // true cuando solo debe marcarse activo en la ruta exacta (por ejemplo "/admin").
  exacto: boolean;
  // Número que se muestra junto al elemento (0 = sin número).
  contador: number;
}

function estaActivo(ruta: string, elemento: ElementoMenu): boolean {
  return elemento.exacto ? ruta === elemento.to : ruta.startsWith(elemento.to);
}

// Pantalla de espera mientras se cargan los datos o se redirige al usuario.
export function PantallaCarga() {
  return (
    <div className="grid min-h-screen place-items-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <div
          className="size-8 animate-spin rounded-full border-4 border-muted border-t-primary"
          role="status"
          aria-label="Cargando"
        />
      </div>
    </div>
  );
}

// Lista de enlaces del menú lateral (se reutiliza en el menú desplegable del móvil).
function ListaMenu({
  elementos,
  ruta,
  alNavegar,
}: {
  elementos: ElementoMenu[];
  ruta: string;
  alNavegar?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1">
      {elementos.map((elemento) => {
        const activo = estaActivo(ruta, elemento);
        return (
          <Link
            key={elemento.to}
            to={elemento.to}
            {...(alNavegar ? { onClick: alNavegar } : {})}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              activo
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <elemento.icono className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{elemento.etiqueta}</span>
            {elemento.contador > 0 ? (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-bold",
                  activo
                    ? "bg-sidebar text-sidebar-foreground"
                    : "bg-sidebar-primary text-sidebar-primary-foreground",
                )}
              >
                {elemento.contador}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

// Estructura común de las pantallas internas:
// - Computadora: menú lateral fijo.
// - Móvil: barra superior con menú desplegable y, si se indica, menú inferior.
// También protege las rutas: sin sesión vuelve al acceso y cada rol va a su panel.
export function MarcoAplicacion({
  rol,
  etiquetaRol,
  elementos,
  inferior,
  accionesSuperiores,
  children,
}: {
  rol: Rol;
  etiquetaRol: string;
  elementos: ElementoMenu[];
  inferior?: ElementoMenu[];
  accionesSuperiores?: ReactNode;
  children: ReactNode;
}) {
  const { listo, usuario, cerrarSesion } = useDatos();
  const navegar = useNavigate();
  const ruta = useLocation({ select: (ubicacion) => ubicacion.pathname });
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    if (!listo) return;

    if (!usuario) {
      void navegar({ to: "/" });
    } else if (usuario.rol !== rol) {
      if (usuario.rol === "admin") {
        void navegar({ to: "/admin" });
      } else if (usuario.rol === "operador") {
        void navegar({ to: "/operador" });
      } else {
        void navegar({ to: "/inicio" });
      }
    }
  }, [listo, usuario, rol, navegar]);

  if (!listo || !usuario || usuario.rol !== rol) return <PantallaCarga />;

  const pieUsuario = (
    <div className="border-t border-sidebar-border pt-4">
      <div className="flex items-center gap-3 px-1">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sidebar-accent font-display text-lg font-bold text-sidebar-accent-foreground">
          {usuario.nombre.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-sidebar-foreground">{usuario.nombre}</p>
          <p className="truncate text-xs text-sidebar-foreground/60">{etiquetaRol}</p>
        </div>
      </div>
      <Button
        variant="ghost"
        className="mt-3 w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        onClick={cerrarSesion}
      >
        <LogOut /> Cerrar sesión
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Menú lateral para computadoras */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar p-4 lg:flex">
        <div className="px-1 pb-6 pt-2">
          <Logo claro />
          <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-sidebar-foreground/50">
            {etiquetaRol}
          </p>
        </div>
        <div className="flex-1 overflow-y-auto">
          <ListaMenu elementos={elementos} ruta={ruta} />
        </div>
        {pieUsuario}
      </aside>

      {/* Barra superior para móviles y tablets */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-sidebar-border bg-sidebar px-4 py-3 lg:hidden">
        <Logo claro />
        <div className="flex items-center gap-1">
          {accionesSuperiores}
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            aria-label="Abrir menú"
            onClick={() => setMenuAbierto(true)}
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </header>

      <Sheet open={menuAbierto} onOpenChange={setMenuAbierto}>
        <SheetContent side="left" className="flex w-72 flex-col border-sidebar-border bg-sidebar p-4">
          <SheetTitle className="px-1 pt-2">
            <Logo claro />
          </SheetTitle>
          <SheetDescription className="px-1 text-xs uppercase tracking-widest text-sidebar-foreground/50">
            {etiquetaRol}
          </SheetDescription>
          <div className="mt-2 flex-1 overflow-y-auto">
            <ListaMenu elementos={elementos} ruta={ruta} alNavegar={() => setMenuAbierto(false)} />
          </div>
          {pieUsuario}
        </SheetContent>
      </Sheet>

      <main className={cn("lg:pl-64", inferior ? "pb-24 lg:pb-0" : "")}>
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>

      {/* Menú inferior para móviles */}
      {inferior ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-20 grid border-t border-sidebar-border bg-sidebar lg:hidden"
          style={{ gridTemplateColumns: `repeat(${inferior.length}, minmax(0, 1fr))` }}
          aria-label="Navegación principal"
        >
          {inferior.map((elemento) => {
            const activo = estaActivo(ruta, elemento);
            return (
              <Link
                key={elemento.to}
                to={elemento.to}
                className={cn(
                  "flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-semibold transition-colors",
                  activo ? "text-sidebar-primary" : "text-sidebar-foreground/65",
                )}
              >
                <elemento.icono className="size-5" />
                <span className="truncate">{elemento.etiqueta}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
