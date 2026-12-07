import { generarId } from "@/lib/formato";
import type { Datos, Usuario } from "@/tipos";
import { conNotificacion } from "./notificaciones";
import { exito, fallo, type Resultado } from "./resultado";

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO_VALIDO = /^\+?[\d\s-]{7,15}$/;

function normalizar(correo: string): string {
  return correo.trim().toLowerCase();
}

// Comprueba el correo y la contraseña contra los usuarios guardados.
// Es una autenticación de demostración: en producción la valida el servidor.
export function iniciarSesion(datos: Datos, correo: string, contrasena: string): Resultado<Usuario> {
  if (!correo.trim() || !contrasena) return fallo("Escribe tu correo y tu contraseña.");
  const usuario = datos.usuarios.find((u) => u.correo === normalizar(correo));
  if (!usuario || usuario.contrasena !== contrasena) {
    return fallo("Correo o contraseña incorrectos.");
  }
  return exito(datos, usuario);
}

export interface EntradaRegistro {
  nombre: string;
  correo: string;
  telefono: string;
  contrasena: string;
  confirmar: string;
}

// Registra un cliente nuevo. Valida campos completos, formato del correo,
// teléfono, longitud de la contraseña y que el correo no esté repetido.
export function registrarUsuario(datos: Datos, entrada: EntradaRegistro): Resultado<Usuario> {
  const nombre = entrada.nombre.trim();
  const correo = normalizar(entrada.correo);
  const telefono = entrada.telefono.trim();

  if (nombre.split(/\s+/).length < 2) return fallo("Escribe tus nombres y apellidos.");
  if (!CORREO_VALIDO.test(correo)) return fallo("Escribe un correo electrónico válido.");
  if (!TELEFONO_VALIDO.test(telefono)) return fallo("Escribe un número de teléfono válido.");
  if (entrada.contrasena.length < 6) {
    return fallo("La contraseña debe tener al menos 6 caracteres.");
  }
  if (entrada.contrasena !== entrada.confirmar) return fallo("Las contraseñas no coinciden.");
  if (datos.usuarios.some((u) => u.correo === correo)) {
    return fallo("Ya existe una cuenta con ese correo.");
  }

  const usuario: Usuario = {
    id: generarId("usu"),
    nombre,
    correo,
    telefono,
    contrasena: entrada.contrasena,
    rol: "cliente",
  };
  return exito(
    conNotificacion(
      { ...datos, usuarios: [...datos.usuarios, usuario] },
      usuario.id,
      "reserva",
      "¡Bienvenido a ReservaGol!",
      "Tu cuenta está lista. Ya puedes reservar tu primera cancha.",
    ),
    usuario,
  );
}

// Indica si existe una cuenta con ese correo (primer paso de la recuperación).
export function existeCorreo(datos: Datos, correo: string): boolean {
  return datos.usuarios.some((u) => u.correo === normalizar(correo));
}

// Recuperación de contraseña simulada: como el prototipo no envía correos,
// el usuario define la contraseña nueva directamente.
export function restablecerContrasena(
  datos: Datos,
  correo: string,
  nueva: string,
  confirmar: string,
): Resultado {
  const usuario = datos.usuarios.find((u) => u.correo === normalizar(correo));
  if (!usuario) return fallo("No encontramos una cuenta con ese correo.");
  if (nueva.length < 6) return fallo("La contraseña debe tener al menos 6 caracteres.");
  if (nueva !== confirmar) return fallo("Las contraseñas no coinciden.");
  return exito(
    {
      ...datos,
      usuarios: datos.usuarios.map((u) => (u.id === usuario.id ? { ...u, contrasena: nueva } : u)),
    },
    null,
  );
}

// Actualiza el nombre y el teléfono del perfil.
export function actualizarPerfil(
  datos: Datos,
  usuarioId: string,
  cambios: { nombre: string; telefono: string },
): Resultado {
  const nombre = cambios.nombre.trim();
  const telefono = cambios.telefono.trim();
  if (nombre.split(/\s+/).length < 2) return fallo("Escribe tus nombres y apellidos.");
  if (!TELEFONO_VALIDO.test(telefono)) return fallo("Escribe un número de teléfono válido.");
  return exito(
    {
      ...datos,
      usuarios: datos.usuarios.map((u) => (u.id === usuarioId ? { ...u, nombre, telefono } : u)),
    },
    null,
  );
}
