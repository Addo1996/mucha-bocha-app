
import { createFileRoute } from "@tanstack/react-router";
import { Package, Search } from "lucide-react";
import { useState } from "react";

import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { tieneStockBajo } from "@/servicios/tienda";

export const Route = createFileRoute("/operador/productos")({
  head: () =>
    cabecera(
      "Catálogo de productos",
      "Consulta los productos, precios y existencias de la tienda.",
    ),
  component: ProductosOperador,
});

// Catálogo de productos disponible para consulta del operador.
function ProductosOperador() {
  const { datos } = useDatos();
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("");

  const categorias = [
    ...new Set(datos.productos.map((p) => p.categoria)),
  ].sort();

  const productos = datos.productos.filter(
    (p) =>
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
      (!categoria || p.categoria === categoria),
  );

  return (
    <div>
      <EncabezadoPagina
        titulo="Catálogo de productos"
        descripcion={`${productos.length} productos encontrados`}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <Campo
          id="buscar-producto-operador"
          etiqueta="Buscar producto"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        <div>
          <label
            htmlFor="categoria-producto-operador"
            className="mb-1.5 block text-sm font-medium"
          >
            Categoría
          </label>
          <select
            id="categoria-producto-operador"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {productos.length === 0 ? (
        <EstadoVacio
          icono={Package}
          titulo="Sin productos"
          descripcion="No hay productos que coincidan con la búsqueda."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {productos.map((p) => (
            <article key={p.id} className="tarjeta overflow-hidden">
              <img
                src={p.imagen}
                alt={p.nombre}
                className="aspect-[4/3] w-full bg-muted object-contain"
              />

              <div className="p-4">
                <p className="text-xs font-semibold uppercase text-muted-foreground">
                  {p.categoria}
                </p>

                <h2 className="mt-1 text-xl font-bold">{p.nombre}</h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {p.descripcion}
                </p>

                <div className="mt-3 space-y-2">
                  <p className="font-bold">
                    Precio de venta:{" "}
                    {formatearMoneda(
                      p.precio,
                      datos.configuracion.moneda,
                    )}
                  </p>

                  <p
                    className={
                      p.stock === 0
                        ? "text-sm font-semibold text-destructive"
                        : tieneStockBajo(
                              p,
                              datos.configuracion.stockMinimo,
                            )
                          ? "text-sm font-semibold text-warning-foreground"
                          : "text-sm text-muted-foreground"
                    }
                  >
                    {p.stock === 0
                      ? "Agotado"
                      : tieneStockBajo(
                            p,
                            datos.configuracion.stockMinimo,
                          )
                        ? `Stock bajo: ${p.stock} unidades`
                        : `Disponible: ${p.stock} unidades`}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
