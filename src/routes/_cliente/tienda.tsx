import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, ShoppingBag, ShoppingCart } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { agregarAlCarrito, calcularCarrito } from "@/servicios/tienda";

export const Route = createFileRoute("/_cliente/tienda")({
  head: () => cabecera("Tienda", "Bebidas, snacks y artículos deportivos disponibles en la cancha."),
  component: PantallaTienda,
});

function PantallaTienda() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();
  const [categoria, setCategoria] = useState("Todos");
  const moneda = datos.configuracion.moneda;

  const categorias = ["Todos", ...new Set(datos.productos.map((p) => p.categoria))];
  const productos = datos.productos.filter((p) => categoria === "Todos" || p.categoria === categoria);
  const carrito = calcularCarrito(datos, usuario.id);

  return (
    <div>
      <EncabezadoPagina titulo="Tienda" descripcion="Compra lo que necesitas y retíralo en la cancha.">
        <Button asChild variant={carrito.unidades > 0 ? "default" : "outline"}>
          <Link to="/carrito">
            <ShoppingCart /> Carrito ({carrito.unidades})
          </Link>
        </Button>
      </EncabezadoPagina>

      <div className="mb-5 flex flex-wrap gap-2">
        {categorias.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategoria(c)}
            aria-pressed={c === categoria}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
              c === categoria
                ? "border-secondary bg-secondary text-secondary-foreground"
                : "bg-card text-muted-foreground hover:border-primary",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {productos.length === 0 ? (
        <EstadoVacio icono={ShoppingBag} titulo="Sin productos" descripcion="No hay productos en esta categoría por ahora." />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {productos.map((producto) => {
            const enCarrito = carrito.lineas.find((l) => l.producto.id === producto.id)?.cantidad ?? 0;
            const agotado = producto.stock === 0;
            return (
              <article key={producto.id} className="tarjeta tarjeta-interactiva flex flex-col overflow-hidden">
                <div className="relative">
                  <img src={producto.imagen} alt={producto.nombre} className={cn("aspect-square w-full object-cover", agotado ? "opacity-50" : "")} />
                  {enCarrito > 0 ? (
                    <span className="absolute right-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                      {enCarrito} en carrito
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{producto.categoria}</p>
                  <h2 className="font-display text-xl font-bold leading-tight">{producto.nombre}</h2>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{producto.descripcion}</p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <span className="font-display text-2xl font-bold">{formatearMoneda(producto.precio, moneda)}</span>
                    <span className={cn("text-xs font-semibold", agotado ? "text-destructive" : "text-muted-foreground")}>
                      {agotado ? "Agotado" : `Stock: ${producto.stock}`}
                    </span>
                  </div>
                  <Button
                    className="mt-3 w-full font-bold"
                    disabled={agotado}
                    onClick={() =>
                      accion((d) => agregarAlCarrito(d, usuario.id, producto.id), `${producto.nombre} agregado al carrito.`)
                    }
                  >
                    <Plus /> Agregar
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
