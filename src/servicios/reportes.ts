import { claveFecha, formatearFechaCorta, sumarDias } from "@/lib/formato";
import type { Datos } from "@/tipos";
import { tieneStockBajo } from "./tienda";

// Tarjetas estadísticas del panel administrativo.
export function calcularEstadisticas(datos: Datos) {
  const pedidosPagados = datos.pedidos.filter((p) => p.estado === "pagado");
  return {
    totalReservas: datos.reservas.length,
    reservasPendientes: datos.reservas.filter((r) => r.estado === "pendiente").length,
    reservasConfirmadas: datos.reservas.filter((r) => r.estado === "confirmada").length,
    productosDisponibles: datos.productos.filter((p) => p.stock > 0).length,
    productosStockBajo: datos.productos.filter((p) =>
      tieneStockBajo(p, datos.configuracion.stockMinimo),
    ).length,
    // Ventas de la tienda con pago aprobado.
    ventasTotales: pedidosPagados.reduce((suma, p) => suma + p.total, 0),
    pagosPorRevisar: datos.pagos.filter((p) => p.estado === "pendiente" && p.metodo !== null)
      .length,
  };
}

// Datos para los gráficos y tablas de la sección de reportes.
// Los ingresos solo cuentan pagos aprobados por el administrador.
export function calcularReportes(datos: Datos, ahora: Date, dias = 7) {
  const aprobados = datos.pagos.filter((p) => p.estado === "aprobado");
  const ingresosReservas = aprobados
    .filter((p) => p.concepto === "reserva")
    .reduce((s, p) => s + p.monto, 0);
  const ingresosVentas = aprobados
    .filter((p) => p.concepto === "compra")
    .reduce((s, p) => s + p.monto, 0);

  // Serie diaria de los últimos días: reservas creadas e ingresos aprobados.
  const porDia = Array.from({ length: dias }, (_, i) => {
    const fecha = claveFecha(sumarDias(ahora, i - (dias - 1)));
    const delDia = aprobados.filter(
      (p) => claveFecha(new Date(p.revisadoEn ?? p.creadoEn)) === fecha,
    );
    return {
      fecha,
      dia: formatearFechaCorta(fecha),
      reservas: datos.reservas.filter((r) => r.fecha === fecha && r.estado !== "cancelada").length,
      ingresosReservas: delDia
        .filter((p) => p.concepto === "reserva")
        .reduce((s, p) => s + p.monto, 0),
      ingresosVentas: delDia.filter((p) => p.concepto === "compra").reduce((s, p) => s + p.monto, 0),
    };
  });

  // Productos más vendidos según los pedidos pagados.
  const vendidos = new Map<string, { nombre: string; unidades: number; ingresos: number }>();
  for (const pedido of datos.pedidos) {
    if (pedido.estado !== "pagado") continue;
    for (const item of pedido.items) {
      const previo = vendidos.get(item.productoId) ?? {
        nombre: item.nombre,
        unidades: 0,
        ingresos: 0,
      };
      vendidos.set(item.productoId, {
        nombre: item.nombre,
        unidades: previo.unidades + item.cantidad,
        ingresos: previo.ingresos + item.cantidad * item.precio,
      });
    }
  }
  const masVendidos = [...vendidos.values()].sort((a, b) => b.unidades - a.unidades).slice(0, 6);

  const reservasPorEstado = (["pendiente", "confirmada", "completada", "cancelada"] as const).map(
    (estado) => ({
      estado,
      cantidad: datos.reservas.filter((r) => r.estado === estado).length,
    }),
  );

  const reservasPorCancha = datos.canchas.map((c) => ({
    cancha: c.nombre,
    cantidad: datos.reservas.filter((r) => r.canchaId === c.id && r.estado !== "cancelada").length,
  }));

  return {
    ingresosReservas,
    ingresosVentas,
    ingresosTotales: ingresosReservas + ingresosVentas,
    porDia,
    masVendidos,
    reservasPorEstado,
    reservasPorCancha,
  };
}
