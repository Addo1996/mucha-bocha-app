
import { createFileRoute } from "@tanstack/react-router";
import {
  Plus,
  Users,
  UserRound,
  ShieldCheck,
  ClipboardList,
  Save,
  Pencil,
  Trash2,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { Selector } from "@/componentes/admin/Selector";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import {
  crearOperador,
  editarOperador,
  eliminarOperador,
  type EntradaOperador,
  type EntradaEditarOperador,
} from "@/servicios/autenticacion";

export const Route = createFileRoute("/admin/usuarios")({
  head: () => cabecera("Gestión de usuarios", "Administra los clientes y operadores del sistema."),
  component: UsuariosAdmin,
});

const NUEVO_OPERADOR: EntradaOperador = {
  nombre: "",
  correo: "",
  telefono: "",
  contrasena: "",
  confirmar: "",
};

const OPERADOR_VACIO: EntradaEditarOperador = {
  nombre: "",
  correo: "",
  telefono: "",
  contrasena: "",
  confirmar: "",
};

// Permite consultar, crear, editar y eliminar operadores.
function UsuariosAdmin() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();

  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState("todos");
  const [entrada, setEntrada] = useState<EntradaOperador | null>(null);
  const [operadorEditar, setOperadorEditar] = useState<string | null>(null);
  const [datosEdicion, setDatosEdicion] =
    useState<EntradaEditarOperador>(OPERADOR_VACIO);
  const [operadorEliminar, setOperadorEliminar] = useState<{
    id: string;
    nombre: string;
  } | null>(null);

  const operadores = datos.usuarios.filter((u) => u.rol === "operador");
  const clientes = datos.usuarios.filter((u) => u.rol === "cliente");
  const administradores = datos.usuarios.filter((u) => u.rol === "admin");

  // Aplica los filtros por nombre, correo y rol.
  const usuariosFiltrados = useMemo(() => {
    return datos.usuarios.filter((u) => {
      const coincideBusqueda =
        u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        u.correo.toLowerCase().includes(busqueda.toLowerCase());

      const coincideRol = filtroRol === "todos" || u.rol === filtroRol;

      return coincideBusqueda && coincideRol;
    });
  }, [datos.usuarios, busqueda, filtroRol]);

  // Crea una cuenta de operador.
  function guardar(e: FormEvent) {
    e.preventDefault();
    if (!entrada) return;

    const resultado = accion(
      (d) =>
        crearOperador(d, entrada, {
          id: usuario.id,
          nombre: usuario.nombre,
        }),
      "Cuenta de operador creada correctamente.",
    );

    if (resultado.ok) setEntrada(null);
  }

  // Abre el formulario con los datos actuales del operador.
  function abrirEdicion(operadorId: string) {
    const operador = datos.usuarios.find(
      (u) => u.id === operadorId && u.rol === "operador",
    );

    if (!operador) return;

    setDatosEdicion({
      nombre: operador.nombre,
      correo: operador.correo,
      telefono: operador.telefono,
      contrasena: "",
      confirmar: "",
    });

    setOperadorEditar(operador.id);
  }

  // Guarda los cambios del operador.
  function guardarEdicion(e: FormEvent) {
    e.preventDefault();
    if (!operadorEditar) return;

    const resultado = accion(
      (d) =>
        editarOperador(d, operadorEditar, datosEdicion, {
          id: usuario.id,
          nombre: usuario.nombre,
        }),
      "Cuenta de operador actualizada correctamente.",
    );

    if (resultado.ok) {
      setOperadorEditar(null);
      setDatosEdicion(OPERADOR_VACIO);
    }
  }

  // Elimina el operador después de confirmar.
  function confirmarEliminacion() {
    if (!operadorEliminar) return;

    const resultado = accion(
      (d) =>
        eliminarOperador(d, operadorEliminar.id, {
          id: usuario.id,
          nombre: usuario.nombre,
        }),
      "Cuenta de operador eliminada correctamente.",
    );

    if (resultado.ok) setOperadorEliminar(null);
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Gestión de usuarios"
        descripcion="Consulta las cuentas registradas y administra los operadores."
      >
        <Button onClick={() => setEntrada({ ...NUEVO_OPERADOR })}>
          <Plus />
          Crear operador
        </Button>
      </EncabezadoPagina>

      {/* Resumen de usuarios registrados. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="tarjeta p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Clientes</p>
            <UserRound className="size-5 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold">{clientes.length}</p>
        </div>

        <div className="tarjeta p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Operadores</p>
            <ClipboardList className="size-5 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold">{operadores.length}</p>
        </div>

        <div className="tarjeta p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Administradores</p>
            <ShieldCheck className="size-5 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold">{administradores.length}</p>
        </div>
      </div>

      {/* Búsqueda y filtro de usuarios. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="buscar-usuario"
          etiqueta="Buscar usuario"
          placeholder="Nombre o correo electrónico"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        <Selector
          id="filtro-rol"
          etiqueta="Filtrar por rol"
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value)}
        >
          <option value="todos">Todos los roles</option>
          <option value="cliente">Clientes</option>
          <option value="operador">Operadores</option>
          <option value="admin">Administradores</option>
        </Selector>
      </div>

      {/* Listado de usuarios. */}
      <div className="tarjeta overflow-hidden">
        <div className="border-b p-5">
          <h2 className="text-lg font-bold">Usuarios registrados</h2>
          <p className="text-sm text-muted-foreground">
            Resultados encontrados: {usuariosFiltrados.length}
          </p>
        </div>

        {usuariosFiltrados.length === 0 ? (
          <EstadoVacio
            icono={Users}
            titulo="No hay usuarios"
            descripcion="No se encontraron usuarios con los criterios seleccionados."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nombre</th>
                  <th className="px-4 py-3 font-semibold">Correo</th>
                  <th className="px-4 py-3 font-semibold">Teléfono</th>
                  <th className="px-4 py-3 font-semibold">Rol</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {usuariosFiltrados.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{u.nombre}</td>
                    <td className="px-4 py-3">{u.correo}</td>
                    <td className="px-4 py-3">{u.telefono}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                        {u.rol === "admin"
                          ? "Administrador"
                          : u.rol === "operador"
                            ? "Operador"
                            : "Cliente"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.rol === "operador" ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => abrirEdicion(u.id)}
                          >
                            <Pencil />
                            Editar
                          </Button>

                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              setOperadorEliminar({
                                id: u.id,
                                nombre: u.nombre,
                              })
                            }
                          >
                            <Trash2 />
                            Eliminar
                          </Button>
                        </div>
                      ) : (
                        <span className="block text-right text-xs text-muted-foreground">
                          Sin acciones
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Formulario para crear operadores. */}
      <Dialog
        open={entrada !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setEntrada(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear cuenta de operador</DialogTitle>
            <DialogDescription>
              Completa los datos para registrar un nuevo operador. El rol se
              asignará automáticamente.
            </DialogDescription>
          </DialogHeader>

          {entrada ? (
            <form onSubmit={guardar} className="space-y-4">
              <Campo
                id="operador-nombre"
                etiqueta="Nombres y apellidos"
                required
                value={entrada.nombre}
                onChange={(e) =>
                  setEntrada({ ...entrada, nombre: e.target.value })
                }
              />

              <Campo
                id="operador-correo"
                etiqueta="Correo electrónico"
                type="email"
                required
                value={entrada.correo}
                onChange={(e) =>
                  setEntrada({ ...entrada, correo: e.target.value })
                }
              />

              <Campo
                id="operador-telefono"
                etiqueta="Teléfono"
                type="tel"
                required
                value={entrada.telefono}
                onChange={(e) =>
                  setEntrada({ ...entrada, telefono: e.target.value })
                }
              />

              <Campo
                id="operador-contrasena"
                etiqueta="Contraseña"
                type="password"
                required
                value={entrada.contrasena}
                onChange={(e) =>
                  setEntrada({ ...entrada, contrasena: e.target.value })
                }
              />

              <Campo
                id="operador-confirmar"
                etiqueta="Confirmar contraseña"
                type="password"
                required
                value={entrada.confirmar}
                onChange={(e) =>
                  setEntrada({ ...entrada, confirmar: e.target.value })
                }
              />

              <DialogFooter>
                <Button type="submit">
                  <Save />
                  Crear operador
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Formulario para editar operadores. */}
      <Dialog
        open={operadorEditar !== null}
        onOpenChange={(abierto) => {
          if (!abierto) {
            setOperadorEditar(null);
            setDatosEdicion(OPERADOR_VACIO);
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar cuenta de operador</DialogTitle>
            <DialogDescription>
              Actualiza los datos del operador. La contraseña es opcional.
              Si no la modificas, se conservará la actual.
            </DialogDescription>
          </DialogHeader>

          {operadorEditar ? (
            <form onSubmit={guardarEdicion} className="space-y-4">
              <Campo
                id="editar-operador-nombre"
                etiqueta="Nombres y apellidos"
                required
                value={datosEdicion.nombre}
                onChange={(e) =>
                  setDatosEdicion({
                    ...datosEdicion,
                    nombre: e.target.value,
                  })
                }
              />

              <Campo
                id="editar-operador-correo"
                etiqueta="Correo electrónico"
                type="email"
                required
                value={datosEdicion.correo}
                onChange={(e) =>
                  setDatosEdicion({
                    ...datosEdicion,
                    correo: e.target.value,
                  })
                }
              />

              <Campo
                id="editar-operador-telefono"
                etiqueta="Teléfono"
                type="tel"
                required
                value={datosEdicion.telefono}
                onChange={(e) =>
                  setDatosEdicion({
                    ...datosEdicion,
                    telefono: e.target.value,
                  })
                }
              />

              <div className="border-t pt-4">
                <p className="mb-3 text-sm font-semibold">
                  Cambiar contraseña (opcional)
                </p>

                <div className="space-y-4">
                  <Campo
                    id="editar-operador-contrasena"
                    etiqueta="Nueva contraseña"
                    type="password"
                    value={datosEdicion.contrasena}
                    onChange={(e) =>
                      setDatosEdicion({
                        ...datosEdicion,
                        contrasena: e.target.value,
                      })
                    }
                  />

                  <Campo
                    id="editar-operador-confirmar"
                    etiqueta="Confirmar nueva contraseña"
                    type="password"
                    value={datosEdicion.confirmar}
                    onChange={(e) =>
                      setDatosEdicion({
                        ...datosEdicion,
                        confirmar: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <DialogFooter>
                <Button type="submit">
                  <Save />
                  Guardar cambios
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Confirmación antes de eliminar un operador. */}
      <AlertDialog
        open={operadorEliminar !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setOperadorEliminar(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar cuenta de operador?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar la cuenta de{" "}
              <strong>{operadorEliminar?.nombre}</strong>? Esta acción no se
              puede deshacer desde esta pantalla.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmarEliminacion}
            >
              Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
