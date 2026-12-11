import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { crearDatosIniciales } from "@/datos/semilla";
import {
  borrarDatos,
  CLAVES_ALMACENAMIENTO,
  guardarDatos,
  guardarSesion,
  leerDatos,
  leerSesion,
  VERSION_DATOS,
} from "@/servicios/almacenamiento";
import { mantenimiento } from "@/servicios/reservas";
import type { Resultado } from "@/servicios/resultado";
import { toast } from "sonner";
import type { Datos, Usuario } from "@/tipos";

// Datos vacíos que se usan mientras se lee LocalStorage (y durante el render del servidor).
const DATOS_VACIOS: Datos = {
  version: VERSION_DATOS,
  usuarios: [],
  auditoria: [],
  canchas: [],
  horarios: [],
  bloqueos: [],
  reservas: [],
  productos: [],
  carritos: {},
  pedidos: [],
  pagos: [],
  notificaciones: [],
  movimientos: [],
  configuracion: {
    moneda: "USD",
    banco: "",
    titular: "",
    tipoCuenta: "",
    numeroCuenta: "",
    stockMinimo: 5,
  },
};

interface ValorDatos {
  // false hasta que los datos se cargan desde LocalStorage.
  listo: boolean;
  datos: Datos;
  usuario: Usuario | null;
  // Ejecuta una operación de negocio (de src/servicios) y guarda el resultado.
  ejecutar: <T>(operacion: (datos: Datos) => Resultado<T>) => Resultado<T>;
  abrirSesion: (usuarioId: string) => void;
  cerrarSesion: () => void;
  reiniciarDemo: () => void;
}

const ContextoDatos = createContext<ValorDatos | null>(null);

// Proveedor único del estado de la aplicación. Cliente y administrador leen los
// mismos datos, por eso lo que hace uno se refleja de inmediato en el otro.
export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [listo, setListo] = useState(false);
  const [datos, setDatos] = useState<Datos>(DATOS_VACIOS);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const datosRef = useRef<Datos>(DATOS_VACIOS);

  const aplicar = useCallback((nuevos: Datos) => {
    datosRef.current = nuevos;
    setDatos(nuevos);
  }, []);

  // Carga inicial: se hace en un efecto porque LocalStorage solo existe en el navegador.
  useEffect(() => {
    const ahora = new Date();
    const guardados = leerDatos() ?? crearDatosIniciales(ahora);
    const datosConAuditoria: Datos = {
      ...guardados,
      auditoria: guardados.auditoria ?? [],
    };

    const actualizados = mantenimiento(datosConAuditoria, ahora);
    guardarDatos(actualizados);
    aplicar(actualizados);
    setUsuarioId(leerSesion());
    setListo(true);

    // Mantiene sincronizadas varias pestañas (por ejemplo, cliente en una y administrador en otra).
    const alCambiar = (evento: StorageEvent) => {
      if (evento.key !== null && !CLAVES_ALMACENAMIENTO.includes(evento.key)) return;
      const externos = leerDatos();
      if (externos) aplicar(externos);
      setUsuarioId(leerSesion());
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, [aplicar]);

  const ejecutar = useCallback(
    <T,>(operacion: (actuales: Datos) => Resultado<T>): Resultado<T> => {
      // Se parte siempre de lo último guardado: así una reserva hecha en otra
      // pestaña se tiene en cuenta antes de validar (evita reservas duplicadas).
      const base = leerDatos() ?? datosRef.current;
      const resultado = operacion(base);
      if (!resultado.ok) return resultado;
      if (!guardarDatos(resultado.datos)) {
        return {
          ok: false,
          error: "No se pudo guardar: el almacenamiento del navegador está lleno.",
        };
      }
      aplicar(resultado.datos);
      return resultado;
    },
    [aplicar],
  );

  const abrirSesion = useCallback((id: string) => {
    guardarSesion(id);
    setUsuarioId(id);
  }, []);

  const cerrarSesion = useCallback(() => {
    guardarSesion(null);
    setUsuarioId(null);
  }, []);

  // Borra todo y vuelve a crear los datos de demostración.
  const reiniciarDemo = useCallback(() => {
    borrarDatos();
    const nuevos = mantenimiento(crearDatosIniciales(new Date()), new Date());
    guardarDatos(nuevos);
    aplicar(nuevos);
    // La sesión se conserva solo si el usuario sigue existiendo tras el reinicio.
    setUsuarioId((actual) => {
      const sigue = nuevos.usuarios.some((u) => u.id === actual);
      if (!sigue) guardarSesion(null);
      return sigue ? actual : null;
    });
  }, [aplicar]);

  const usuario = useMemo(
    () => datos.usuarios.find((u) => u.id === usuarioId) ?? null,
    [datos.usuarios, usuarioId],
  );

  const valor = useMemo<ValorDatos>(
    () => ({ listo, datos, usuario, ejecutar, abrirSesion, cerrarSesion, reiniciarDemo }),
    [listo, datos, usuario, ejecutar, abrirSesion, cerrarSesion, reiniciarDemo],
  );

  return <ContextoDatos.Provider value={valor}>{children}</ContextoDatos.Provider>;
}

// Hook principal para leer los datos y ejecutar operaciones.
export function useDatos(): ValorDatos {
  const valor = useContext(ContextoDatos);
  if (!valor) throw new Error("useDatos debe usarse dentro de ProveedorDatos");
  return valor;
}

// Devuelve el usuario con sesión iniciada. Solo se usa en pantallas protegidas,
// donde MarcoAplicacion ya comprobó que existe.
export function useUsuarioActual(): Usuario {
  const { usuario } = useDatos();
  if (!usuario) throw new Error("No hay una sesión iniciada");
  return usuario;
}

// Ejecuta una operación y muestra el aviso correspondiente: el mensaje de éxito
// indicado o el error que devolvió la validación.
export function useAccion() {
  const { ejecutar } = useDatos();
  return useCallback(
    <T,>(operacion: (datos: Datos) => Resultado<T>, mensajeExito?: string): Resultado<T> => {
      const resultado = ejecutar(operacion);
      if (!resultado.ok) toast.error(resultado.error);
      else if (mensajeExito) toast.success(mensajeExito);
      return resultado;
    },
    [ejecutar],
  );
}
