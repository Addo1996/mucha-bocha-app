
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Users, UserRound, ShieldCheck, ClipboardList, Save } from "lucide-react";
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
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { Selector } from "@/componentes/admin/Selector";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { crearOperador, type EntradaOperador } from "@/servicios/autenticacion";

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

// Permite consultar usuarios y crear cuentas de operador.
function UsuariosAdmin() {
  const { datos } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();

  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState("todos");
  const [entrada, setEntrada] = useState<EntradaOperador | null>(null);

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

  // Crea una cuenta de operador mediante el servicio de autenticación.
  function guardar(e: FormEvent) {
    e.preventDefault();
    if (!entrada) return;

    const resultado = accion(
      (d) => crearOperador(d, entrada, {
        id: usuario.id,
        nombre: usuario.nombre,
      }),
      "Cuenta de operador creada correctamente.",
    );

    if (resultado.ok) setEntrada(null);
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
              Completa los datos para registrar un nuevo operador. El rol se asignará automáticamente.
            </DialogDescription>
          </DialogHeader>

          {entrada ? (
            <form onSubmit={guardar} className="space-y-4">
              <Campo
                id="operador-nombre"
                etiqueta="Nombres y apellidos"
                required
                value={entrada.nombre}
                onChange={(e) => setEntrada({ ...entrada, nombre: e.target.value })}
              />

              <Campo
                id="operador-correo"
                etiqueta="Correo electrónico"
                type="email"
                required
                value={entrada.correo}
                onChange={(e) => setEntrada({ ...entrada, correo: e.target.value })}
              />

              <Campo
                id="operador-telefono"
                etiqueta="Teléfono"
                type="tel"
                required
                value={entrada.telefono}
                onChange={(e) => setEntrada({ ...entrada, telefono: e.target.value })}
              />

              <Campo
                id="operador-contrasena"
                etiqueta="Contraseña"
                type="password"
                required
                value={entrada.contrasena}
                onChange={(e) => setEntrada({ ...entrada, contrasena: e.target.value })}
              />

              <Campo
                id="operador-confirmar"
                etiqueta="Confirmar contraseña"
                type="password"
                required
                value={entrada.confirmar}
                onChange={(e) => setEntrada({ ...entrada, confirmar: e.target.value })}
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
    </div>
  );
}
