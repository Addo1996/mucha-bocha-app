import { claveFecha, sumarDias } from "@/lib/formato";
import { VERSION_DATOS } from "@/servicios/almacenamiento";
import type {
  Datos,
  EstadoPago,
  EstadoPedido,
  EstadoReserva,
  MovimientoInventario,
  Notificacion,
  Pago,
  Pedido,
  Producto,
  Reserva,
} from "@/tipos";
import { IMAGENES } from "./imagenes";

// Credenciales de demostración que se muestran en la pantalla de acceso.
export const CREDENCIALES_DEMO = {
  cliente: { correo: "cliente@reservagol.com", contrasena: "cliente123" },
  admin: { correo: "admin@reservagol.com", contrasena: "admin123" },
} as const;

// Comprobante de ejemplo (una imagen SVG pequeña) para los pagos ya enviados.
const COMPROBANTE_DEMO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="460"><rect width="360" height="460" fill="#f4f6f4"/><rect x="24" y="24" width="312" height="412" rx="16" fill="#fff" stroke="#d5dbd6"/><text x="180" y="90" font-family="Arial" font-size="20" font-weight="700" text-anchor="middle" fill="#14532d">Comprobante</text><text x="180" y="120" font-family="Arial" font-size="14" text-anchor="middle" fill="#555">de demostración</text><circle cx="180" cy="220" r="48" fill="#22a559"/><path d="M158 220l15 15 30-32" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="180" y="320" font-family="Arial" font-size="14" text-anchor="middle" fill="#555">Transferencia simulada</text><text x="180" y="346" font-family="Arial" font-size="13" text-anchor="middle" fill="#888">Sin valor real</text></svg>`,
  );

// Crea toda la información inicial del prototipo para que nada aparezca vacío.
// Las fechas se calculan a partir de "ahora", así los ejemplos siempre son recientes.
// Todo lo que se crea aquí puede modificarse después desde la interfaz.
export function crearDatosIniciales(ahora: Date): Datos {
  const dia = (desplazamiento: number) => claveFecha(sumarDias(ahora, desplazamiento));
  const iso = (desplazamiento: number, hora = 12) => {
    const fecha = sumarDias(ahora, desplazamiento);
    fecha.setHours(hora, 0, 0, 0);
    return fecha.toISOString();
  };

  const usuarios: Datos["usuarios"] = [
    {
      id: "usu-admin",
      nombre: "Administrador ReservaGol",
      correo: CREDENCIALES_DEMO.admin.correo,
      telefono: "0990000001",
      contrasena: CREDENCIALES_DEMO.admin.contrasena,
      rol: "admin",
    },
    {
      id: "usu-cliente",
      nombre: "Carlos Mendoza",
      correo: CREDENCIALES_DEMO.cliente.correo,
      telefono: "0991234567",
      contrasena: CREDENCIALES_DEMO.cliente.contrasena,
      rol: "cliente",
    },
    {
      id: "usu-andrea",
      nombre: "Andrea Ruiz",
      correo: "andrea@reservagol.com",
      telefono: "0987654321",
      contrasena: "andrea123",
      rol: "cliente",
    },
    {
      id: "usu-luis",
      nombre: "Luis Paredes",
      correo: "luis@reservagol.com",
      telefono: "0976543210",
      contrasena: "luis123",
      rol: "cliente",
    },
  ];

  const canchas: Datos["canchas"] = [
    {
      id: "can-1",
      nombre: "Cancha 1 · La Bombonera",
      tipo: "Fútbol 5",
      descripcion: "Césped sintético al aire libre con iluminación LED.",
      precioHora: 25,
      imagen: IMAGENES.cancha1,
    },
    {
      id: "can-2",
      nombre: "Cancha 2 · El Monumental",
      tipo: "Fútbol 7",
      descripcion: "Cancha amplia para equipos de siete jugadores.",
      precioHora: 40,
      imagen: IMAGENES.cancha2,
    },
    {
      id: "can-3",
      nombre: "Cancha 3 · Techada",
      tipo: "Fútbol 5",
      descripcion: "Cancha cubierta, ideal para jugar con lluvia o sol fuerte.",
      precioHora: 30,
      imagen: IMAGENES.cancha3,
    },
  ];

  // Horas base de 08:00 a 22:00. La de las 13:00 empieza desactivada como ejemplo.
  const horarios: Datos["horarios"] = Array.from({ length: 15 }, (_, i) => {
    const hora = `${String(i + 8).padStart(2, "0")}:00`;
    return { id: `hor-${hora}`, hora, activo: hora !== "13:00" };
  });


  const productos: Producto[] = [
    {
      id: "pro-agua",
      nombre: "Agua 600 ml",
      descripcion: "Botella de agua sin gas, bien fría.",
      categoria: "Bebidas",
      precio: 0.75,
      costoAdquisicion: 0.30,
      stock: 48,
      imagen: IMAGENES.agua,
    },
    {
      id: "pro-hidratante",
      nombre: "Bebida hidratante",
      descripcion: "Repone sales y energía después del partido.",
      categoria: "Bebidas",
      precio: 1.50,
      costoAdquisicion: 0.85,
      stock: 30,
      imagen: IMAGENES.hidratante,
    },
    {
      id: "pro-gaseosa",
      nombre: "Gaseosa en lata",
      descripcion: "Lata de 355 ml servida con hielo.",
      categoria: "Bebidas",
      precio: 1.25,
      costoAdquisicion: 0.65,
      stock: 4,
      imagen: IMAGENES.gaseosa,
    },
    {
      id: "pro-snack",
      nombre: "Papas fritas",
      descripcion: "Funda individual de papas crocantes.",
      categoria: "Snacks",
      precio: 0.90,
      costoAdquisicion: 0.45,
      stock: 22,
      imagen: IMAGENES.snack,
    },
    {
      id: "pro-barra",
      nombre: "Barra energética",
      descripcion: "Avena, frutos secos y miel.",
      categoria: "Snacks",
      precio: 1.25,
      costoAdquisicion: 0.60,
      stock: 3,
      imagen: IMAGENES.barra,
    },
    {
      id: "pro-balon",
      nombre: "Balón de fútbol N.º 5",
      descripcion: "Balón cosido para césped sintético.",
      categoria: "Deportes",
      precio: 18.00,
      costoAdquisicion: 10.00,
      stock: 8,
      imagen: IMAGENES.balon,
    },
    {
      id: "pro-canilleras",
      nombre: "Canilleras",
      descripcion: "Par de canilleras ligeras con ajuste elástico.",
      categoria: "Deportes",
      precio: 10.00,
      costoAdquisicion: 5.00,
      stock: 10,
      imagen: IMAGENES.canilleras,
    },
    {
      id: "pro-medias",
      nombre: "Medias deportivas",
      descripcion: "Medias largas de fútbol, talla única.",
      categoria: "Deportes",
      precio: 5.00,
      costoAdquisicion: 2.00,
      stock: 15,
      imagen: IMAGENES.medias,
    },
  ];


  const reservas: Reserva[] = [];
  const pedidos: Pedido[] = [];
  const pagos: Pago[] = [];
  const movimientos: MovimientoInventario[] = [];
  let numero = 100;

  // Crea un pago de ejemplo. "enviado" indica que el cliente ya adjuntó su comprobante.
  function pagoDemo(
    usuarioId: string,
    concepto: Pago["concepto"],
    referenciaId: string,
    monto: number,
    estado: EstadoPago,
    enviado: boolean,
    diaPago: number,
  ): string {
    numero += 1;
    const id = `pag-${numero}`;
    pagos.push({
      id,
      usuarioId,
      concepto,
      referenciaId,
      monto,
      referencia: `RG-DEMO${numero}`,
      metodo: enviado ? "transferencia" : null,
      comprobante: enviado ? COMPROBANTE_DEMO : null,
      comprobanteNombre: enviado ? "comprobante-demo.svg" : null,
      estado,
      creadoEn: iso(diaPago, 9),
      enviadoEn: enviado ? iso(diaPago, 10) : null,
      revisadoEn: estado === "pendiente" ? null : iso(diaPago, 11),
    });
    return id;
  }

  function reservaDemo(
    usuarioId: string,
    canchaId: string,
    desplazamiento: number,
    hora: string,
    estado: EstadoReserva,
    estadoPago: EstadoPago,
    enviado: boolean,
  ) {
    numero += 1;
    const id = `res-${numero}`;
    const precio = canchas.find((c) => c.id === canchaId)?.precioHora ?? 0;
    const pagoId = pagoDemo(
      usuarioId,
      "reserva",
      id,
      precio,
      estadoPago,
      enviado,
      Math.min(desplazamiento, 0),
    );
    reservas.push({
      id,
      usuarioId,
      canchaId,
      fecha: dia(desplazamiento),
      hora,
      precio,
      estado,
      pagoId,
      recordatorioEnviado: false,
      creadaEn: iso(Math.min(desplazamiento, 0) - 1, 18),
    });
  }

  function pedidoDemo(
    usuarioId: string,
    desplazamiento: number,
    items: [productoId: string, cantidad: number][],
    estado: EstadoPedido,
    estadoPago: EstadoPago,
  ) {
    numero += 1;
    const id = `ped-${numero}`;
    const lineas = items.flatMap(([productoId, cantidad]) => {
      const producto = productos.find((p) => p.id === productoId);
      if (!producto) return [];
      movimientos.push({
        id: `mov-${numero}-${productoId}`,
        productoId,
        nombreProducto: producto.nombre,
        tipo: "venta",
        cantidad: -cantidad,
        fecha: iso(desplazamiento, 9),
      });
      return [{ productoId, nombre: producto.nombre, precio: producto.precio, cantidad }];
    });
    const total = lineas.reduce((suma, l) => suma + l.precio * l.cantidad, 0);
    const pagoId = pagoDemo(usuarioId, "compra", id, total, estadoPago, true, desplazamiento);
    pedidos.push({ id, usuarioId, items: lineas, total, estado, pagoId, creadoEn: iso(desplazamiento, 9) });
  }

  // Reservas del cliente de demostración.
  reservaDemo("usu-cliente", "can-1", 1, "19:00", "confirmada", "aprobado", true);
  reservaDemo("usu-cliente", "can-2", 3, "20:00", "pendiente", "pendiente", false);
  reservaDemo("usu-cliente", "can-3", -4, "18:00", "completada", "aprobado", true);
  // Reservas de otros clientes: sirven para ver horarios ocupados y pagos por revisar.
  reservaDemo("usu-andrea", "can-1", 1, "18:00", "pendiente", "pendiente", true);
  reservaDemo("usu-andrea", "can-2", 1, "20:00", "confirmada", "aprobado", true);
  reservaDemo("usu-luis", "can-1", 1, "20:00", "confirmada", "aprobado", true);
  reservaDemo("usu-luis", "can-3", 2, "19:00", "pendiente", "pendiente", false);
  reservaDemo("usu-andrea", "can-3", -1, "19:00", "completada", "aprobado", true);
  reservaDemo("usu-luis", "can-1", -2, "20:00", "completada", "aprobado", true);
  reservaDemo("usu-andrea", "can-2", -3, "21:00", "completada", "aprobado", true);
  reservaDemo("usu-luis", "can-1", -5, "19:00", "completada", "aprobado", true);
  reservaDemo("usu-andrea", "can-3", -6, "17:00", "cancelada", "rechazado", true);

  // Ventas de la tienda de los últimos días.
  pedidoDemo("usu-cliente", -4, [["pro-agua", 4], ["pro-hidratante", 2]], "pagado", "aprobado");
  pedidoDemo("usu-andrea", -3, [["pro-gaseosa", 3], ["pro-snack", 3]], "pagado", "aprobado");
  pedidoDemo("usu-luis", -2, [["pro-balon", 1], ["pro-agua", 6]], "pagado", "aprobado");
  pedidoDemo("usu-andrea", -1, [["pro-medias", 2], ["pro-barra", 4]], "pagado", "aprobado");
  pedidoDemo("usu-luis", 0, [["pro-hidratante", 5], ["pro-snack", 2]], "pagado", "aprobado");
  pedidoDemo("usu-cliente", 0, [["pro-canilleras", 1], ["pro-agua", 2]], "pendiente", "pendiente");

  const notificaciones: Notificacion[] = [
    {
      id: "not-1",
      usuarioId: "usu-cliente",
      tipo: "pago",
      titulo: "Pago aprobado",
      mensaje: "Tu pago de la Cancha 1 fue aprobado. Tu reserva está confirmada.",
      leida: false,
      fecha: iso(0, 11),
    },
    {
      id: "not-2",
      usuarioId: "usu-cliente",
      tipo: "reserva",
      titulo: "Reserva registrada",
      mensaje: "Tu reserva en la Cancha 2 quedó pendiente de pago.",
      leida: false,
      fecha: iso(0, 9),
    },
    {
      id: "not-3",
      usuarioId: "usu-cliente",
      tipo: "compra",
      titulo: "Compra registrada",
      mensaje: "Tu pedido de la tienda está en revisión de pago.",
      leida: true,
      fecha: iso(0, 9),
    },
    {
      id: "not-4",
      usuarioId: "usu-cliente",
      tipo: "recordatorio",
      titulo: "Recordatorio de reserva",
      mensaje: "Recuerda llegar 10 minutos antes de tu partido.",
      leida: true,
      fecha: iso(-4, 12),
    },
  ];

  return {
    version: VERSION_DATOS,
    usuarios,
    auditoria: [],
    canchas,
    horarios,
    // Ejemplo de horarios no disponibles: mantenimiento de la cancha techada mañana.
    bloqueos: [
      { canchaId: "can-3", fecha: dia(1), hora: "10:00" },
      { canchaId: "can-3", fecha: dia(1), hora: "11:00" },
    ],
    reservas,
    productos,
    carritos: {},
    pedidos,
    pagos,
    notificaciones,
    movimientos: movimientos.reverse(),
    configuracion: {
      moneda: "USD",
      banco: "Banco de Demostración",
      titular: "ReservaGol S.A.",
      tipoCuenta: "Cuenta corriente",
      numeroCuenta: "0000-1234-5678",
      stockMinimo: 5,
    },
  };
}
