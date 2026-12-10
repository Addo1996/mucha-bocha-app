import { beforeEach, describe, expect, it } from "vitest";
import { crearDatosIniciales } from "@/datos/semilla";
import {
  agregarAlCarrito,
  calcularCarrito,
  cambiarCantidad,
  crearPedido,
  guardarProducto,
  eliminarProducto,
  ajustarStock,
} from "@/servicios/tienda";
import {
  crearReserva,
  estadoHorario,
  alternarBloqueo,
  agregarHorario,
  actualizarPrecioCancha,
  cambiarEstadoReserva,
} from "@/servicios/reservas";
import { revisarPago, enviarComprobante } from "@/servicios/pagos";
import { registrarUsuario, iniciarSesion } from "@/servicios/autenticacion";
import { guardarDatos, leerDatos } from "@/servicios/almacenamiento";
import { calcularReportes } from "@/servicios/reportes";
import type { Datos } from "@/tipos";

const ahora = new Date("2026-12-10T10:00:00");
let datos: Datos;
beforeEach(() => {
  datos = crearDatosIniciales(ahora);
  localStorage.clear();
});

describe("Reglas del prototipo ReservaGol", () => {
  it("utiliza dólares USD", () => {
    expect(datos.configuracion.moneda).toBe("USD");
  });
  it("impide que dos clientes reserven el mismo horario", () => {
    const primera = crearReserva(
      datos,
      { usuarioId: "usu-cliente", canchaId: "can-1", fecha: "2026-12-12", hora: "16:00" },
      ahora,
    );
    expect(primera.ok).toBe(true);
    if (!primera.ok) throw new Error(primera.error);
    const segunda = crearReserva(
      primera.datos,
      { usuarioId: "usu-andrea", canchaId: "can-1", fecha: "2026-12-12", hora: "16:00" },
      ahora,
    );
    expect(segunda.ok).toBe(false);
    expect(estadoHorario(primera.datos, "can-1", "2026-12-12", "16:00", ahora)).toBe("reservado");
  });
  it("no reactiva una reserva cancelada cuando otra ocupa el horario", () => {
    const r = datos.reservas.find(
      (r) => r.usuarioId === "usu-cliente" && r.estado === "confirmada",
    );
    if (!r) throw new Error("Falta reserva");
    datos.reservas.push({ ...r, id: "res-cancelada", estado: "cancelada" });
    expect(cambiarEstadoReserva(datos, "res-cancelada", "confirmada", ahora).ok).toBe(false);
  });
  it("permite crear horarios y bloquear disponibilidad sin alterar reservas ocupadas", () => {
    const nuevo = agregarHorario(datos, "07:00");
    if (!nuevo.ok) throw new Error(nuevo.error);
    expect(nuevo.datos.horarios.some((h) => h.hora === "07:00")).toBe(true);
    const bloqueo = alternarBloqueo(nuevo.datos, "can-1", "2026-12-12", "07:00");
    if (!bloqueo.ok) throw new Error(bloqueo.error);
    expect(estadoHorario(bloqueo.datos, "can-1", "2026-12-12", "07:00", ahora)).toBe(
      "no-disponible",
    );
    expect(alternarBloqueo(datos, "can-1", "2026-12-11", "19:00").ok).toBe(false);
  });
  it("permite editar tarifas de demostración conservando reservas anteriores", () => {
    const resultado = actualizarPrecioCancha(datos, "can-1", 35);
    if (!resultado.ok) throw new Error(resultado.error);
    expect(resultado.datos.canchas.find((c) => c.id === "can-1")?.precioHora).toBe(35);
    expect(resultado.datos.reservas.find((r) => r.canchaId === "can-1")?.precio).toBe(25);
  });
  it("calcula el total del carrito y no permite superar las existencias", () => {
    const agregado = agregarAlCarrito(datos, "usu-cliente", "pro-agua", 3);
    if (!agregado.ok) throw new Error(agregado.error);
    expect(calcularCarrito(agregado.datos, "usu-cliente").total).toBe(3);
    expect(cambiarCantidad(agregado.datos, "usu-cliente", "pro-agua", 49).ok).toBe(false);
  });
  it("descuenta productos comprados y registra la venta en inventario", () => {
    const agregado = agregarAlCarrito(datos, "usu-cliente", "pro-agua", 2);
    if (!agregado.ok) throw new Error(agregado.error);
    const pedido = crearPedido(agregado.datos, "usu-cliente", ahora);
    if (!pedido.ok) throw new Error(pedido.error);
    expect(pedido.datos.productos.find((p) => p.id === "pro-agua")?.stock).toBe(46);
    expect(pedido.datos.movimientos[0]?.cantidad).toBe(-2);
    expect(calcularCarrito(pedido.datos, "usu-cliente").unidades).toBe(0);
  });
  it("mantiene el pago pendiente hasta revisión y confirma la reserva al aprobar", () => {
    const creado = crearReserva(
      datos,
      { usuarioId: "usu-cliente", canchaId: "can-1", fecha: "2026-12-12", hora: "16:00" },
      ahora,
    );
    if (!creado.ok) throw new Error(creado.error);
    expect(revisarPago(creado.datos, creado.valor.pago.id, true, ahora).ok).toBe(false);
    const enviado = enviarComprobante(
      creado.datos,
      creado.valor.pago.id,
      { metodo: "qr", comprobante: null, comprobanteNombre: null },
      ahora,
    );
    if (!enviado.ok) throw new Error(enviado.error);
    expect(enviado.datos.pagos.find((p) => p.id === creado.valor.pago.id)?.estado).toBe(
      "pendiente",
    );
    const aprobado = revisarPago(enviado.datos, creado.valor.pago.id, true, ahora);
    if (!aprobado.ok) throw new Error(aprobado.error);
    expect(aprobado.datos.reservas.find((r) => r.id === creado.valor.reserva.id)?.estado).toBe(
      "confirmada",
    );
    expect(
      aprobado.datos.notificaciones.some(
        (n) => n.usuarioId === "usu-cliente" && n.titulo === "Pago aprobado",
      ),
    ).toBe(true);
  });
  it("permite crear editar y eliminar productos sin borrar compras históricas", () => {
    const creado = guardarProducto(
      datos,
      {
        id: null,
        nombre: "Toalla deportiva",
        descripcion: "Toalla",
        categoria: "Deportes",
        precio: 8,
        stock: 6,
        imagen: "",
      },
      ahora,
    );
    if (!creado.ok) throw new Error(creado.error);
    const editado = guardarProducto(creado.datos, { ...creado.valor, precio: 9 }, ahora);
    if (!editado.ok) throw new Error(editado.error);
    expect(editado.valor.precio).toBe(9);
    const eliminado = eliminarProducto(editado.datos, editado.valor.id);
    if (!eliminado.ok) throw new Error(eliminado.error);
    expect(eliminado.datos.productos.some((p) => p.id === editado.valor.id)).toBe(false);
    expect(eliminado.datos.pedidos.length).toBe(datos.pedidos.length);
  });
  it("actualiza stock con valores enteros y rechaza existencias negativas", () => {
    expect(ajustarStock(datos, "pro-agua", -1, ahora).ok).toBe(false);
    const ajuste = ajustarStock(datos, "pro-agua", 52, ahora);
    if (!ajuste.ok) throw new Error(ajuste.error);
    expect(ajuste.datos.productos.find((p) => p.id === "pro-agua")?.stock).toBe(52);
    expect(ajuste.datos.movimientos[0]?.cantidad).toBe(4);
  });
  it("conserva datos al recargar mediante LocalStorage", () => {
    const ajuste = ajustarStock(datos, "pro-agua", 51, ahora);
    if (!ajuste.ok) throw new Error(ajuste.error);
    expect(guardarDatos(ajuste.datos)).toBe(true);
    expect(leerDatos()?.productos.find((p) => p.id === "pro-agua")?.stock).toBe(51);
  });
  it("registra clientes y valida su inicio de sesión", () => {
    const registro = registrarUsuario(datos, {
      nombre: "Pedro Pérez",
      correo: "pedro@example.com",
      telefono: "0991234567",
      contrasena: "prueba123",
      confirmar: "prueba123",
    });
    if (!registro.ok) throw new Error(registro.error);
    expect(registro.valor.rol).toBe("cliente");
    expect(iniciarSesion(registro.datos, "pedro@example.com", "prueba123").ok).toBe(true);
    expect(iniciarSesion(registro.datos, "pedro@example.com", "incorrecta").ok).toBe(false);
  });
  it("reporta únicamente ingresos de pagos aprobados", () => {
    expect(calcularReportes(datos, ahora).ingresosTotales).toBe(317.75);
  });
});
