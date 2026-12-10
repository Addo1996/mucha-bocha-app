import type { Datos } from "@/tipos";

// Capa de persistencia del prototipo. Es el único archivo que conoce LocalStorage:
// para conectar un backend real basta con reemplazar estas funciones por llamadas
// a la API REST (o por AsyncStorage en React Native).

// Al cambiar la estructura de los datos se sube la versión y se regeneran los datos de demostración.
export const VERSION_DATOS = 3;
const CLAVE_DATOS = "reservagol:datos";
const CLAVE_SESION = "reservagol:sesion";

export function leerDatos(): Datos | null {
  try {
    const texto = window.localStorage.getItem(CLAVE_DATOS);
    if (!texto) return null;
    const datos = JSON.parse(texto) as Datos;
    return datos.version === VERSION_DATOS ? datos : null;
  } catch {
    return null;
  }
}

// Devuelve false cuando el navegador no puede guardar (por ejemplo, almacenamiento lleno).
export function guardarDatos(datos: Datos): boolean {
  try {
    window.localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos));
    return true;
  } catch {
    return false;
  }
}

export function borrarDatos(): void {
  window.localStorage.removeItem(CLAVE_DATOS);
}

// La sesión solo guarda el id del usuario que inició sesión.
export function leerSesion(): string | null {
  try {
    return window.localStorage.getItem(CLAVE_SESION);
  } catch {
    return null;
  }
}

export function guardarSesion(usuarioId: string | null): void {
  try {
    if (usuarioId) window.localStorage.setItem(CLAVE_SESION, usuarioId);
    else window.localStorage.removeItem(CLAVE_SESION);
  } catch {
    // Sin almacenamiento la sesión dura hasta recargar la página.
  }
}

export const CLAVES_ALMACENAMIENTO = [CLAVE_DATOS, CLAVE_SESION];
