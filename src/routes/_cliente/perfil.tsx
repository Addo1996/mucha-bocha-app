import { createFileRoute } from "@tanstack/react-router";
import { LogOut, RotateCcw } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { useAccion, useDatos, useUsuarioActual } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { actualizarPerfil } from "@/servicios/autenticacion";

export const Route = createFileRoute("/_cliente/perfil")({
  head: () => cabecera("Mi perfil", "Tus datos personales."),
  component: PantallaPerfil,
});

function PantallaPerfil() {
  const { cerrarSesion, reiniciarDemo } = useDatos();
  const usuario = useUsuarioActual();
  const accion = useAccion();
  const [nombre, setNombre] = useState(usuario.nombre);
  const [telefono, setTelefono] = useState(usuario.telefono);

  function guardar(evento: FormEvent) {
    evento.preventDefault();
    accion((d) => actualizarPerfil(d, usuario.id, { nombre, telefono }), "Perfil actualizado.");
  }

  return (
    <div className="mx-auto max-w-xl">
      <EncabezadoPagina titulo="Mi perfil" descripcion="Actualiza tus datos personales." />
      <form onSubmit={guardar} className="tarjeta space-y-4 p-5">
        <Campo etiqueta="Nombres y apellidos" id="perfil-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <Campo etiqueta="Correo electrónico" id="perfil-correo" value={usuario.correo} disabled readOnly />
        <Campo etiqueta="Número de teléfono" id="perfil-telefono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
        <Button type="submit" className="w-full font-bold">Guardar cambios</Button>
      </form>
      <div className="tarjeta mt-4 space-y-2 p-5">
        <Button variant="outline" className="w-full" onClick={cerrarSesion}>
          <LogOut /> Cerrar sesión
        </Button>
        <Button
          variant="ghost"
          className="w-full"
          onClick={() => {
            reiniciarDemo();
            toast.success("Datos de demostración restaurados.");
          }}
        >
          <RotateCcw /> Restaurar datos de demostración
        </Button>
      </div>
    </div>
  );
}
