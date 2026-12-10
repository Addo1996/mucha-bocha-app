import { generarId, generarReferencia } from "@/lib/formato";
import type {
  Datos,
  ItemCarrito,
  MovimientoInventario,
  Pago,
  Pedido,
  Producto,
} from "@/tipos";
import { conNotificacion } from "./notificaciones";
import { exito, fallo, type Resultado } from "./resultado";

export interface LineaCarrito {
  producto: Producto;
  cantidad: number;
  subtotal: number;
}

function carritoDe(datos: Datos, usuarioId: string): ItemCarrito[] {
  return datos.carritos[usuarioId] ?? [];
}

function conCarrito(datos: Datos, usuarioId: string, items: ItemCarrito[]): Datos {
  return { ...datos, carritos: { ...datos.carritos, [usuarioId]: items } };
}

// Calcula las líneas, el subtotal y el total del carrito de un usuario.
// El prototipo no aplica impuestos ni recargos, por eso total = subtotal.
export function calcularCarrito(
  datos: Datos,
  usuarioId: string,
): { lineas: LineaCarrito[]; unidades: number; subtotal: number; total: number } {
  const lineas: LineaCarrito[] = [];
  for (const item of carritoDe(datos, usuarioId)) {
    const producto = datos.productos.find((p) => p.id === item.productoId);
    if (!producto) continue;
    lineas.push({ producto, cantidad: item.cantidad, subtotal: producto.precio * item.cantidad });
  }
  const subtotal = lineas.reduce((suma, l) => suma + l.subtotal, 0);
  const unidades = lineas.reduce((suma, l) => suma + l.cantidad, 0);
  return { lineas, unidades, subtotal, total: subtotal };
}

// Agrega una unidad (o varias) de un producto al carrito, sin superar el stock.
export function agregarAlCarrito(
  datos: Datos,
  usuarioId: string,
  productoId: string,
  cantidad = 1,
): Resultado {
  const producto = datos.productos.find((p) => p.id === productoId);
  if (!producto) return fallo("El producto ya no existe.");
  const items = carritoDe(datos, usuarioId);
  const enCarrito = items.find((i) => i.productoId === productoId)?.cantidad ?? 0;
  return cambiarCantidad(datos, usuarioId, productoId, enCarrito + cantidad);
}

// Define la cantidad exacta de un producto en el carrito. Con 0 lo elimina.
export function cambiarCantidad(
  datos: Datos,
  usuarioId: string,
  productoId: string,
  cantidad: number,
): Resultado {
  const producto = datos.productos.find((p) => p.id === productoId);
  if (!producto) return fallo("El producto ya no existe.");
  if (!Number.isInteger(cantidad) || cantidad < 0) return fallo("Cantidad no válida.");
  if (cantidad > producto.stock) {
    return fallo(
      producto.stock === 0
        ? `${producto.nombre} está agotado.`
        : `Solo quedan ${producto.stock} unidades de ${producto.nombre}.`,
    );
  }
  const resto = carritoDe(datos, usuarioId).filter((i) => i.productoId !== productoId);
  const items = cantidad === 0 ? resto : [...resto, { productoId, cantidad }];
  return exito(conCarrito(datos, usuarioId, items), null);
}

// Elimina un producto del carrito.
export function quitarDelCarrito(datos: Datos, usuarioId: string, productoId: string): Resultado {
  return exito(
    conCarrito(
      datos,
      usuarioId,
      carritoDe(datos, usuarioId).filter((i) => i.productoId !== productoId),
    ),
    null,
  );
}

function movimiento(
  producto: Producto,
  tipo: MovimientoInventario["tipo"],
  cantidad: number,
  ahora: Date,
): MovimientoInventario {
  return {
    id: generarId("mov"),
    productoId: producto.id,
    nombreProducto: producto.nombre,
    tipo,
    cantidad,
    fecha: ahora.toISOString(),
  };
}

// Convierte el carrito en un pedido:
// 1. Valida que haya stock suficiente de cada producto.
// 2. Descuenta del inventario las unidades vendidas y registra el movimiento.
// 3. Crea el pedido y su pago pendiente, y vacía el carrito.
export function crearPedido(
  datos: Datos,
  usuarioId: string,
  ahora: Date,
): Resultado<{ pedido: Pedido; pago: Pago }> {
  const { lineas, total } = calcularCarrito(datos, usuarioId);
  if (lineas.length === 0) return fallo("Tu carrito está vacío.");

  for (const linea of lineas) {
    if (linea.cantidad > linea.producto.stock) {
      return fallo(`No hay stock suficiente de ${linea.producto.nombre}.`);
    }
  }

  const pedidoId = generarId("ped");
  const pagoId = generarId("pag");
  const pedido: Pedido = {
    id: pedidoId,
    usuarioId,
    items: lineas.map((l) => ({
      productoId: l.producto.id,
      nombre: l.producto.nombre,
      precio: l.producto.precio,
      cantidad: l.cantidad,
    })),
    total,
    estado: "pendiente",
    pagoId,
    creadoEn: ahora.toISOString(),
  };
  const pago: Pago = {
    id: pagoId,
    usuarioId,
    concepto: "compra",
    referenciaId: pedidoId,
    monto: total,
    referencia: generarReferencia(),
    metodo: null,
    comprobante: null,
    comprobanteNombre: null,
    estado: "pendiente",
    creadoEn: ahora.toISOString(),
    enviadoEn: null,
    revisadoEn: null,
  };

  const productos = datos.productos.map((p) => {
    const linea = lineas.find((l) => l.producto.id === p.id);
    return linea ? { ...p, stock: p.stock - linea.cantidad } : p;
  });
  const movimientos = [
    ...lineas.map((l) => movimiento(l.producto, "venta", -l.cantidad, ahora)),
    ...datos.movimientos,
  ];

  const actualizado = conNotificacion(
    {
      ...conCarrito(datos, usuarioId, []),
      productos,
      movimientos,
      pedidos: [pedido, ...datos.pedidos],
      pagos: [pago, ...datos.pagos],
    },
    usuarioId,
    "compra",
    "Compra registrada",
    `Tu pedido de ${lineas.length} producto(s) quedó pendiente de pago.`,
    ahora,
  );
  return exito(actualizado, { pedido, pago });
}

// Devuelve al inventario los productos de un pedido (se usa cuando se rechaza su pago).
export function devolverStock(datos: Datos, pedido: Pedido, ahora: Date): Datos {
  const nuevos: MovimientoInventario[] = [];
  const productos = datos.productos.map((p) => {
    const item = pedido.items.find((i) => i.productoId === p.id);
    if (!item) return p;
    nuevos.push(movimiento(p, "devolucion", item.cantidad, ahora));
    return { ...p, stock: p.stock + item.cantidad };
  });
  return { ...datos, productos, movimientos: [...nuevos, ...datos.movimientos] };
}

export interface EntradaProducto {
  id: string | null;
  nombre: string;
  descripcion: string;
  categoria: string;
  precio: number;
  costoAdquisicion: number;
  stock: number;
  imagen: string;
}

// Crea un producto nuevo (id null) o edita uno existente. Valida los datos obligatorios.
export function guardarProducto(
  datos: Datos,
  entrada: EntradaProducto,
  ahora: Date = new Date(),
): Resultado<Producto> {
  const nombre = entrada.nombre.trim();
  if (nombre.length < 2) return fallo("Escribe el nombre del producto.");
  if (!entrada.categoria.trim()) return fallo("Selecciona una categoría.");
  if (!Number.isFinite(entrada.precio) || entrada.precio <= 0) {
    return fallo("El precio debe ser mayor a cero.");
  }
  if (!Number.isFinite(entrada.costoAdquisicion) || entrada.costoAdquisicion < 0) {
  return fallo("El costo de adquisición no puede ser negativo.");
}
  if (!Number.isInteger(entrada.stock) || entrada.stock < 0) {
    return fallo("El stock debe ser un número entero igual o mayor a cero.");
  }

  const base = {
  nombre,
  descripcion: entrada.descripcion.trim(),
  categoria: entrada.categoria.trim(),
  precio: entrada.precio,
  costoAdquisicion: entrada.costoAdquisicion,
  stock: entrada.stock,
  imagen: entrada.imagen,
};

  if (entrada.id === null) {
    const producto: Producto = { id: generarId("pro"), ...base };
    return exito(
      {
        ...datos,
        productos: [...datos.productos, producto],
        movimientos:
          producto.stock > 0
            ? [movimiento(producto, "ajuste", producto.stock, ahora), ...datos.movimientos]
            : datos.movimientos,
      },
      producto,
    );
  }

  const anterior = datos.productos.find((p) => p.id === entrada.id);
  if (!anterior) return fallo("El producto ya no existe.");
  const producto: Producto = { id: anterior.id, ...base };
  const diferencia = producto.stock - anterior.stock;
  return exito(
    {
      ...datos,
      productos: datos.productos.map((p) => (p.id === producto.id ? producto : p)),
      movimientos:
        diferencia !== 0
          ? [movimiento(producto, "ajuste", diferencia, ahora), ...datos.movimientos]
          : datos.movimientos,
    },
    producto,
  );
}

// Elimina un producto de la tienda y lo quita de todos los carritos.
export function eliminarProducto(datos: Datos, productoId: string): Resultado {
  const carritos: Record<string, ItemCarrito[]> = {};
  for (const [usuarioId, items] of Object.entries(datos.carritos)) {
    carritos[usuarioId] = items.filter((i) => i.productoId !== productoId);
  }
  return exito(
    { ...datos, productos: datos.productos.filter((p) => p.id !== productoId), carritos },
    null,
  );
}

// Fija la cantidad existente de un producto y registra el ajuste en el inventario.
export function ajustarStock(
  datos: Datos,
  productoId: string,
  nuevoStock: number,
  ahora: Date = new Date(),
): Resultado {
  const producto = datos.productos.find((p) => p.id === productoId);
  if (!producto) return fallo("El producto ya no existe.");
  if (!Number.isInteger(nuevoStock) || nuevoStock < 0) {
    return fallo("El stock debe ser un número entero igual o mayor a cero.");
  }
  const diferencia = nuevoStock - producto.stock;
  if (diferencia === 0) return exito(datos, null);
  return exito(
    {
      ...datos,
      productos: datos.productos.map((p) => (p.id === productoId ? { ...p, stock: nuevoStock } : p)),
      movimientos: [movimiento(producto, "ajuste", diferencia, ahora), ...datos.movimientos],
    },
    null,
  );
}

// Un producto tiene stock bajo cuando le quedan pocas unidades (incluye los agotados).
export function tieneStockBajo(producto: Producto, stockMinimo: number): boolean {
  return producto.stock <= stockMinimo;
}
