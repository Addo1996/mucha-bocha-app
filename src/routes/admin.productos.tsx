import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Trash2, Package, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { Selector } from "@/componentes/admin/Selector";
import { useAccion, useDatos } from "@/contexto/DatosContexto";
import { IMAGENES } from "@/datos/imagenes";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { guardarProducto, eliminarProducto, type EntradaProducto } from "@/servicios/tienda";
// Servicio encargado de guardar las actividades realizadas en el sistema.
import { registrarAuditoria } from "@/servicios/auditoria";
import type { Producto } from "@/tipos";
import { comprimirImagen } from "@/lib/imagenes";

export const Route = createFileRoute("/admin/productos")({
  head: () =>
    cabecera(
      "Gestión de productos",
      "Agrega, edita o elimina productos, precios e imágenes de la tienda.",
    ),
  component: ProductosAdmin,
});
const NUEVO: EntradaProducto = {
  id: null,
  nombre: "",
  descripcion: "",
  categoria: "Bebidas",
  precio: 1,
  costoAdquisicion: 0,
  stock: 0,
  imagen: IMAGENES.agua,
};

// El catálogo se comparte con la tienda del cliente; el historial de compras se conserva al eliminar.
function ProductosAdmin() {
  const { datos, usuario } = useDatos();
  const accion = useAccion();
  const [busqueda, setBusqueda] = useState("");
  const [entrada, setEntrada] = useState<EntradaProducto | null>(null);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  const [borrar, setBorrar] = useState<Producto | null>(null);
  const productos = datos.productos.filter((p) =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()),
  );

  function guardar(e: FormEvent) {
    e.preventDefault();
    if (!entrada) return;

    const r = accion((d) => {
      // Primero ejecutamos la operación normal de guardar el producto.
      const resultado = guardarProducto(d, entrada);

      // Si la validación falla, no registramos ninguna actividad.
      if (!resultado.ok) return resultado;

      // Identificamos si se está creando un producto o editando uno existente.
      const esNuevo = entrada.id === null;

      // Registramos la actividad del usuario responsable.
      const datosAuditados = registrarAuditoria(resultado.datos, {
        usuarioId: usuario?.id ?? "desconocido",
        nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
        accion: esNuevo ? "crear" : "editar",
        modulo: "Productos",
        descripcion: `${esNuevo ? "Creó" : "Editó"} el producto "${resultado.valor.nombre}".`,
      });

      // Devolvemos los datos del producto junto con el nuevo registro de auditoría.
      return {
        ...resultado,
        datos: datosAuditados,
      };
    }, "Producto guardado.");

    if (r.ok) setEntrada(null);
  }

  return (
    <div>
      <EncabezadoPagina
        titulo="Gestión de productos"
        descripcion={`${datos.productos.length} productos en el catálogo`}
      >
        <Button onClick={() => setEntrada({ ...NUEVO })}>
          <Plus />
          Agregar producto
        </Button>
      </EncabezadoPagina>
      <div className="mb-5 max-w-md">
        <Campo
          id="buscar-producto"
          etiqueta="Buscar producto"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>
      {productos.length === 0 ? (
        <EstadoVacio
          icono={Package}
          titulo="Sin productos"
          descripcion="Agrega un producto o cambia la búsqueda."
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
                <p className="mt-1 text-sm text-muted-foreground">{p.descripcion}</p>
                <div className="mt-3 space-y-1">
                  <p className="font-bold">
                    Precio de venta: {formatearMoneda(p.precio, datos.configuracion.moneda)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Costo: {formatearMoneda(p.costoAdquisicion, datos.configuracion.moneda)}
                  </p>
                  <p className="text-sm font-semibold text-green-600">
                    Ganancia por unidad:{" "}
                    {formatearMoneda(
                      p.precio - p.costoAdquisicion,
                      datos.configuracion.moneda,
                    )}
                  </p>
                  <p className="text-sm">Stock: {p.stock}</p>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setEntrada({ ...p })}>
                    <Pencil />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    title={`Eliminar ${p.nombre}`}
                    aria-label={`Eliminar ${p.nombre}`}
                    className="text-destructive"
                    onClick={() => setBorrar(p)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <Dialog
        open={entrada !== null}
        onOpenChange={(a) => {
          if (!a) setEntrada(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{entrada?.id ? "Editar producto" : "Agregar producto"}</DialogTitle>
            <DialogDescription>Datos y precios de demostración en USD.</DialogDescription>
          </DialogHeader>
          {entrada ? (
            <form onSubmit={guardar} className="space-y-4">
              <Campo
                id="producto-nombre"
                etiqueta="Nombre"
                required
                value={entrada.nombre}
                onChange={(e) => setEntrada({ ...entrada, nombre: e.target.value })}
              />
              <div>
                <Label htmlFor="producto-descripcion">Descripción</Label>
                <Textarea
                  id="producto-descripcion"
                  required
                  value={entrada.descripcion}
                  onChange={(e) => setEntrada({ ...entrada, descripcion: e.target.value })}
                  className="mt-1.5"
                />
              </div>
              <Campo
                id="producto-categoria"
                etiqueta="Categoría"
                required
                value={entrada.categoria}
                onChange={(e) => setEntrada({ ...entrada, categoria: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Campo
                  id="producto-costo"
                  etiqueta="Costo de adquisición (USD)"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={entrada.costoAdquisicion}
                  onChange={(e) =>
                    setEntrada({ ...entrada, costoAdquisicion: Number(e.target.value) })
                  }
                />
                <Campo
                  id="producto-precio"
                  etiqueta="Precio de venta (USD)"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={entrada.precio}
                  onChange={(e) => setEntrada({ ...entrada, precio: Number(e.target.value) })}
                />
                <Campo
                  id="producto-stock"
                  etiqueta="Stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={entrada.stock}
                  onChange={(e) => setEntrada({ ...entrada, stock: Number(e.target.value) })}
                />
              </div>
              <Selector
                id="producto-foto"
                etiqueta="Fotografía"
                value={entrada.imagen}
                onChange={(e) => setEntrada({ ...entrada, imagen: e.target.value })}
              >
                {Object.entries(IMAGENES)
                  .filter(([clave]) => !clave.startsWith("cancha") && clave !== "hero")
                  .map(([clave, url]) => (
                    <option key={clave} value={url}>
                      {clave.charAt(0).toUpperCase() + clave.slice(1)}
                    </option>
                  ))}
              </Selector>
              <div className="space-y-2">
                <Label htmlFor="producto-subir-imagen">
                  O subir fotografía desde tu computadora
                </Label>
                <input
                  id="producto-subir-imagen"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="w-full rounded-md border p-2 text-sm"
                  onChange={async (e) => {
                    const archivo = e.target.files?.[0];
                    if (!archivo) return;

                    setErrorImagen(null);

                    if (archivo.size > 5 * 1024 * 1024) {
                      setErrorImagen("La imagen no debe superar los 5 MB.");
                      e.target.value = "";
                      return;
                    }

                    try {
                      const imagenComprimida = await comprimirImagen(archivo);
                      setEntrada((actual) =>
                        actual ? { ...actual, imagen: imagenComprimida } : actual,
                      );
                    } catch {
                      setErrorImagen("No se pudo procesar la fotografía.");
                    }

                    e.target.value = "";
                  }}
                />

                {errorImagen && (
                  <p className="text-sm text-destructive">{errorImagen}</p>
                )}
              </div>
              <img
                src={entrada.imagen}
                alt="Fotografía seleccionada"
                className="mx-auto h-24 object-contain"
              />
              <DialogFooter>
                <Button type="submit">
                  <Save />
                  Guardar producto
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
      <Dialog
        open={borrar !== null}
        onOpenChange={(a) => {
          if (!a) setBorrar(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar producto</DialogTitle>
            <DialogDescription>
              ¿Eliminar {borrar?.nombre} de la tienda y los carritos? Las compras anteriores se
              conservarán.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBorrar(null)}>
              Volver
            </Button>
            <Button
              variant="destructive"

              onClick={() => {
                if (!borrar) return;

                const r = accion((d) => {
                  // Primero eliminamos el producto mediante el servicio existente.
                  const resultado = eliminarProducto(d, borrar.id);

                  // Si la eliminación falla, no registramos la actividad.
                  if (!resultado.ok) return resultado;

                  // Registramos quién eliminó el producto y cuál fue.
                  const datosAuditados = registrarAuditoria(resultado.datos, {
                    usuarioId: usuario?.id ?? "desconocido",
                    nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
                    accion: "eliminar",
                    modulo: "Productos",
                    descripcion: `Eliminó el producto "${borrar.nombre}".`,
                  });

                  // Guardamos la eliminación junto con su registro de auditoría.
                  return {
                    ...resultado,
                    datos: datosAuditados,
                  };
                }, "Producto eliminado.");

                if (r.ok) setBorrar(null);
              }}

            >
              <Trash2 />
              Eliminar producto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
