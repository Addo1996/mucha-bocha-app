import { createFileRoute } from "@tanstack/react-router";
import { Save, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { useAccion, useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearFechaHora } from "@/lib/formato";
import { ajustarStock, tieneStockBajo } from "@/servicios/tienda";
import { actualizarConfiguracion } from "@/servicios/pagos";
// Servicio encargado de registrar las actividades del inventario.
import { registrarAuditoria } from "@/servicios/auditoria";

export const Route = createFileRoute("/admin/inventario")({
  head: () =>
    cabecera(
      "Control de inventario",
      "Consulta existencias, ajusta stock y revisa los movimientos de la tienda.",
    ),
  component: InventarioAdmin,
});

// Ajustes explícitos de existencias y alertas según el mínimo editable; las ventas descuentan automáticamente.
function InventarioAdmin() {
  const { datos, usuario } = useDatos();
  const accion = useAccion();
  const bajos = datos.productos.filter((p) => tieneStockBajo(p, datos.configuracion.stockMinimo));
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Control de inventario"
        descripcion={`${datos.productos.reduce((s, p) => s + p.stock, 0)} unidades disponibles`}
      />
      <div className="flex items-center gap-3 border-y border-warning/50 py-4 text-warning-foreground">
        <TriangleAlert className="size-6 shrink-0" />
        <p className="font-semibold">
          {bajos.length} productos con stock bajo
          {bajos.length ? `: ${bajos.map((p) => p.nombre).join(", ")}` : ""}
        </p>
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          accion(
            (d) => actualizarConfiguracion(d, { stockMinimo: Number(form.get("minimo")) }),
            "Alerta actualizada.",
          );
        }}
      >
        <Campo
          id="minimo-stock"
          etiqueta="Alerta de stock mínimo"
          name="minimo"
          type="number"
          min="0"
          step="1"
          required
          defaultValue={datos.configuracion.stockMinimo}
        />
        <Button variant="outline" type="submit">
          <Save />
          Guardar mínimo
        </Button>
      </form>
      <section>
        <h2 className="mb-4 text-2xl font-bold uppercase">Existencias</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {datos.productos.map((p) => (
            <form
              key={`${p.id}-${p.stock}`}
              className="tarjeta flex flex-wrap items-center gap-3 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                accion(
                  (d) => {
                    // Guardamos la cantidad anterior antes de realizar el ajuste.
                    const stockAnterior = d.productos.find((producto) => producto.id === p.id)?.stock ?? 0;
                    const stockNuevo = Number(f.get("stock"));

                    // Ejecutamos el ajuste mediante el servicio existente.
                    const resultado = ajustarStock(d, p.id, stockNuevo);

                    if (!resultado.ok || stockAnterior === stockNuevo) return resultado;

                    // Registramos quién realizó el ajuste y los cambios efectuados.
                    const datosAuditados = registrarAuditoria(resultado.datos, {
                      usuarioId: usuario?.id ?? "desconocido",
                      nombreUsuario: usuario?.nombre ?? "Usuario desconocido",
                      accion: "ajustar_stock",
                      modulo: "Inventario",
                      descripcion: `Ajustó el stock de ${p.nombre}: de ${stockAnterior} a ${stockNuevo} unidades.`,
                    });

                    return {
                      ...resultado,
                      datos: datosAuditados,
                    };
                  },
                  "Inventario actualizado.",
                );
              }}
            >
              <img src={p.imagen} alt={p.nombre} className="size-14 object-contain" />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold">{p.nombre}</h3>
                <p
                  className={
                    tieneStockBajo(p, datos.configuracion.stockMinimo)
                      ? "text-sm font-semibold text-warning-foreground"
                      : "text-sm text-muted-foreground"
                  }
                >
                  {p.stock === 0
                    ? "Agotado"
                    : tieneStockBajo(p, datos.configuracion.stockMinimo)
                      ? "Stock bajo"
                      : "Disponible"}
                </p>
              </div>
              <div className="w-20">
                <Campo
                  id={`stock-${p.id}`}
                  etiqueta="Cantidad"
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  defaultValue={p.stock}
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                size="icon"
                title={`Guardar stock de ${p.nombre}`}
                aria-label={`Guardar stock de ${p.nombre}`}
              >
                <Save />
              </Button>
            </form>
          ))}
        </div>
      </section>
      <section className="border-t pt-6">
        <h2 className="mb-4 text-2xl font-bold uppercase">Movimientos de inventario</h2>
        <div className="divide-y">
          {datos.movimientos.map((m) => (
            <div key={m.id} className="flex flex-wrap justify-between gap-2 py-3">
              <div>
                <p className="font-semibold">{m.nombreProducto}</p>
                <p className="text-xs text-muted-foreground">
                  {formatearFechaHora(m.fecha)} ·{" "}
                  {m.tipo === "venta" ? "Venta" : m.tipo === "devolucion" ? "Devolución" : "Ajuste"}
                </p>
              </div>
              <p
                className={
                  m.cantidad < 0 ? "font-bold text-destructive" : "font-bold text-accent-foreground"
                }
              >
                {m.cantidad > 0 ? "+" : ""}
                {m.cantidad} unidades
              </p>
            </div>
          ))}
          {datos.movimientos.length === 0 ? (
            <p className="py-4 text-muted-foreground">No hay movimientos registrados.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
