import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EstadoVacio, FilaDato } from "@/componentes/Bloques";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { calcularCarrito, cambiarCantidad, crearPedido, quitarDelCarrito } from "@/servicios/tienda";
import { registrarAuditoria } from "@/servicios/auditoria";

export const Route = createFileRoute("/_cliente/carrito")({
  head: () => cabecera("Carrito", "Revisa tu compra antes de pagar."),
  component: PantallaCarrito,
});

function PantallaCarrito() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();
  const navegar = useNavigate();
  const moneda = datos.configuracion.moneda;
  const carrito = calcularCarrito(datos, usuario.id);

  // Crea el pedido, descuenta el inventario y lleva al cliente a la pantalla de pago.
  function continuarAlPago() {
    const resultado = accion(
      (d) => {
        // Creamos el pedido mediante el servicio existente.
        const resultadoPedido = crearPedido(d, usuario.id, new Date());

        if (!resultadoPedido.ok) return resultadoPedido;

        const pedido = resultadoPedido.valor.pedido;

        // Registramos la creación de la compra en la auditoría.
        const datosAuditados = registrarAuditoria(resultadoPedido.datos, {
          usuarioId: usuario.id,
          nombreUsuario: usuario.nombre,
          accion: "crear",
          modulo: "Ventas",
          descripcion: `Registró el pedido ${pedido.id} por un total de $${pedido.total.toFixed(2)}.`,
        });

        return {
          ...resultadoPedido,
          datos: datosAuditados,
        };
      },
      "Pedido registrado.",
    );

    if (resultado.ok) {
      void navegar({ to: "/pagar/$pagoId", params: { pagoId: resultado.valor.pago.id } });
    }
  }

  if (carrito.lineas.length === 0) {
    return (
      <div>
        <EncabezadoPagina titulo="Carrito" />
        <EstadoVacio icono={ShoppingCart} titulo="Tu carrito está vacío" descripcion="Agrega bebidas, snacks o artículos deportivos desde la tienda.">
          <Button asChild>
            <Link to="/tienda">Ir a la tienda</Link>
          </Button>
        </EstadoVacio>
      </div>
    );
  }

  return (
    <div>
      <EncabezadoPagina titulo="Carrito" descripcion="Ajusta las cantidades y revisa el resumen de tu compra." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ul className="space-y-3">
          {carrito.lineas.map((linea) => (
            <li key={linea.producto.id} className="tarjeta flex gap-3 p-3">
              <img src={linea.producto.imagen} alt={linea.producto.nombre} className="size-20 shrink-0 rounded-xl object-cover sm:size-24" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{linea.producto.nombre}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatearMoneda(linea.producto.precio, moneda)} c/u · Stock: {linea.producto.stock}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Eliminar ${linea.producto.nombre}`}
                    onClick={() => accion((d) => quitarDelCarrito(d, usuario.id, linea.producto.id), "Producto eliminado del carrito.")}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-full border bg-background p-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full"
                      aria-label="Quitar una unidad"
                      onClick={() => accion((d) => cambiarCantidad(d, usuario.id, linea.producto.id, linea.cantidad - 1))}
                    >
                      <Minus />
                    </Button>
                    <span className="w-8 text-center font-bold" aria-label="Cantidad">{linea.cantidad}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full"
                      aria-label="Agregar una unidad"
                      onClick={() => accion((d) => cambiarCantidad(d, usuario.id, linea.producto.id, linea.cantidad + 1))}
                    >
                      <Plus />
                    </Button>
                  </div>
                  <span className="font-display text-xl font-bold">{formatearMoneda(linea.subtotal, moneda)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Resumen de la compra antes de continuar al pago */}
        <aside className="tarjeta h-fit p-5">
          <h2 className="text-2xl font-bold uppercase">Resumen de compra</h2>
          <div className="mt-2 divide-y">
            {carrito.lineas.map((linea) => (
              <FilaDato key={linea.producto.id} etiqueta={`${linea.cantidad} × ${linea.producto.nombre}`}>
                {formatearMoneda(linea.subtotal, moneda)}
              </FilaDato>
            ))}
            <FilaDato etiqueta="Subtotal">{formatearMoneda(carrito.subtotal, moneda)}</FilaDato>
            <FilaDato etiqueta="Total">
              <span className="font-display text-2xl">{formatearMoneda(carrito.total, moneda)}</span>
            </FilaDato>
          </div>
          <Button size="lg" className="mt-4 h-12 w-full text-base font-bold" onClick={continuarAlPago}>
            Continuar al pago
          </Button>
          <Button asChild variant="ghost" className="mt-2 w-full">
            <Link to="/tienda">Seguir comprando</Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
