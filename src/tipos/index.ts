
// Tipos compartidos por toda la aplicación.
// Este archivo no depende de React ni del navegador, por lo que puede
// reutilizarse sin cambios en una futura app con React Native y Expo.

export type Rol = "cliente" | "admin" | "operador";

export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  // En el prototipo la contraseña se guarda en texto plano dentro de LocalStorage.
  // Un backend real debe guardarla cifrada (hash) y nunca enviarla al navegador.
  contrasena: string;
  rol: Rol;
}

// Acciones que pueden quedar registradas en el módulo de auditoría.
export type TipoAccionAuditoria =
  | "inicio_sesion"
  | "cierre_sesion"
  | "crear"
  | "editar"
  | "eliminar"
  | "cancelar"
  | "ajustar_stock"
  | "aprobar"
  | "rechazar";

// Información de cada actividad realizada dentro del sistema.
export interface RegistroAuditoria {
  id: string;
  usuarioId: string;
  nombreUsuario: string;
  accion: TipoAccionAuditoria;
  modulo: string;
  descripcion: string;
  fecha: string;
}

export interface Cancha {
  id: string;
  nombre: string;
  tipo: string;
  descripcion: string;
  precioHora: number;
  imagen: string;
}

// Hora base en la que se puede reservar (por ejemplo "19:00"). Aplica a todas las canchas.
export interface Horario {
  id: string;
  hora: string;
  activo: boolean;
}

// Bloqueo puntual: un horario de una cancha y fecha concreta que no está disponible.
export interface Bloqueo {
  canchaId: string;
  fecha: string;
  hora: string;
}

export type EstadoReserva =
  | "pendiente"
  | "confirmada"
  | "cancelada"
  | "completada";

export interface Reserva {
  id: string;
  usuarioId: string | null;
  clienteNombre?: string;
  clienteTelefono?: string;
  clienteCorreo?: string;
  canchaId: string;
  fecha: string;
  hora: string;
  precio: number;
  estado: EstadoReserva;
  pagoId: string;
  recordatorioEnviado: boolean;
  creadaEn: string;
}

export interface Producto {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  costoAdquisicion: number;
  precio: number;
  stock: number;
  imagen: string;
}

export interface ItemCarrito {
  productoId: string;
  cantidad: number;
}

export interface ItemPedido {
  productoId: string;
  nombre: string;
  precio: number;
  cantidad: number;
}

export type EstadoPedido = "pendiente" | "pagado" | "rechazado";

export interface Pedido {
  id: string;
  usuarioId: string;
  items: ItemPedido[];
  total: number;
  estado: EstadoPedido;
  pagoId: string;
  creadoEn: string;
}

export type EstadoPago = "pendiente" | "aprobado" | "rechazado";

// Métodos de pago disponibles en el sistema.
// Efectivo se utiliza para pagos presenciales registrados por el operador.
export type MetodoPago = "transferencia" | "qr" | "efectivo";

export type ConceptoPago = "reserva" | "compra";

export interface Pago {
  id: string;
  usuarioId: string | null;
  concepto: ConceptoPago;
  // Id de la reserva o del pedido que se está pagando.
  referenciaId: string;
  monto: number;
  // Código que el cliente escribe en su transferencia para identificarla.
  referencia: string;
  metodo: MetodoPago | null;
  // Imagen del comprobante guardada como data URL (solo para el prototipo).
  comprobante: string | null;
  comprobanteNombre: string | null;
  estado: EstadoPago;
  creadoEn: string;
  enviadoEn: string | null;
  revisadoEn: string | null;
}

export type TipoNotificacion = "reserva" | "recordatorio" | "pago" | "compra";

export interface Notificacion {
  id: string;
  usuarioId: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  leida: boolean;
  fecha: string;
}

export type TipoMovimiento = "venta" | "ajuste" | "devolucion";

export interface MovimientoInventario {
  id: string;
  productoId: string;
  nombreProducto: string;
  tipo: TipoMovimiento;
  // Positivo cuando entra stock, negativo cuando sale.
  cantidad: number;
  fecha: string;
}

export interface Configuracion {
  moneda: string;
  banco: string;
  titular: string;
  tipoCuenta: string;
  numeroCuenta: string;
  // Cantidad a partir de la cual un producto se considera con stock bajo.
  stockMinimo: number;
}

// Todo el estado del prototipo. Equivale a lo que más adelante entregará la API REST.
export interface Datos {
  version: number;
  usuarios: Usuario[];
  auditoria: RegistroAuditoria[];
  canchas: Cancha[];
  horarios: Horario[];
  bloqueos: Bloqueo[];
  reservas: Reserva[];
  productos: Producto[];
  carritos: Record<string, ItemCarrito[]>;
  pedidos: Pedido[];
  pagos: Pago[];
  notificaciones: Notificacion[];
  movimientos: MovimientoInventario[];
  configuracion: Configuracion;
}
