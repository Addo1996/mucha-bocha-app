
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarCheck, ShieldCheck, ShoppingBag, User } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Campo } from "@/componentes/Campo";
import { Logo } from "@/componentes/Logo";
import { useAccion, useDatos } from "@/contexto/DatosContexto";
import { IMAGENES } from "@/datos/imagenes";
import { CREDENCIALES_DEMO } from "@/datos/semilla";
import { cabecera } from "@/lib/cabecera";
import { cn } from "@/lib/utils";
import {
  existeCorreo,
  iniciarSesion,
  registrarUsuario,
  restablecerContrasena,
} from "@/servicios/autenticacion";

export const Route = createFileRoute("/")({
  head: () =>
    cabecera(
      "Reserva tu cancha de fútbol",
      "Reserva canchas de fútbol, compra en la tienda deportiva y gestiona tus pagos en ReservaGol.",
      false,
      IMAGENES.hero,
    ),
  component: PantallaAcceso,
});

type Vista = "ingresar" | "registro" | "recuperar";
type PerfilDemo = keyof typeof CREDENCIALES_DEMO;

const TITULOS: Record<Vista, { titulo: string; descripcion: string }> = {
  ingresar: {
    titulo: "Inicia sesión",
    descripcion: "Entra para reservar tu cancha o administrar el negocio.",
  },
  registro: {
    titulo: "Crea tu cuenta",
    descripcion: "Regístrate como cliente para empezar a reservar.",
  },
  recuperar: {
    titulo: "Recupera tu contraseña",
    descripcion: "Escribe tu correo y define una contraseña nueva.",
  },
};

// Pantalla inicial: ingresar, registrarse y recuperar la contraseña.
function PantallaAcceso() {
  const { listo, datos, usuario, abrirSesion } = useDatos();
  const accion = useAccion();
  const navegar = useNavigate();
  const [vista, setVista] = useState<Vista>("ingresar");
  const [perfil, setPerfil] = useState<PerfilDemo>("cliente");

  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [registro, setRegistro] = useState({
    nombre: "",
    correo: "",
    telefono: "",
    contrasena: "",
    confirmar: "",
  });

  // Recuperación en dos pasos: primero se comprueba el correo y luego se define la contraseña.
  const [correoVerificado, setCorreoVerificado] = useState(false);
  const [nueva, setNueva] = useState("");
  const [confirmarNueva, setConfirmarNueva] = useState("");

  // Con una sesión abierta se va directo al panel que corresponde al rol.
  useEffect(() => {
    if (!listo || !usuario) return;

    if (usuario.rol === "admin") {
      void navegar({ to: "/admin" });
    } else if (usuario.rol === "operador") {
      void navegar({ to: "/operador" });
    } else {
      void navegar({ to: "/inicio" });
    }
  }, [listo, usuario, navegar]);

  // Al elegir un perfil se rellenan las credenciales de demostración.
  function elegirPerfil(rol: PerfilDemo) {
    setPerfil(rol);
    const demo = CREDENCIALES_DEMO[rol];
    setCorreo(demo.correo);
    setContrasena(demo.contrasena);
  }

  function alIngresar(evento: FormEvent) {
    evento.preventDefault();
    const resultado = accion((d) => iniciarSesion(d, correo, contrasena));

    if (resultado.ok) {
      abrirSesion(resultado.valor.id);
      toast.success(`¡Hola, ${resultado.valor.nombre.split(" ")[0] ?? ""}!`);
    }
  }

  function alRegistrar(evento: FormEvent) {
    evento.preventDefault();
    const resultado = accion(
      (d) => registrarUsuario(d, registro),
      "Cuenta creada correctamente.",
    );

    if (resultado.ok) abrirSesion(resultado.valor.id);
  }

  function alRecuperar(evento: FormEvent) {
    evento.preventDefault();

    if (!correoVerificado) {
      if (existeCorreo(datos, correo)) setCorreoVerificado(true);
      else toast.error("No encontramos una cuenta con ese correo.");
      return;
    }

    const resultado = accion(
      (d) => restablecerContrasena(d, correo, nueva, confirmarNueva),
      "Contraseña actualizada. Ya puedes iniciar sesión.",
    );

    if (resultado.ok) {
      setContrasena("");
      setNueva("");
      setConfirmarNueva("");
      setCorreoVerificado(false);
      setVista("ingresar");
    }
  }

  const perfiles: {
    rol: PerfilDemo;
    etiqueta: string;
    icono: typeof User;
  }[] = [
    { rol: "cliente", etiqueta: "Cliente", icono: User },
    { rol: "admin", etiqueta: "Administrador", icono: ShieldCheck },
  ];

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Portada con la imagen de la cancha */}
      <section className="relative flex min-h-64 flex-col justify-between overflow-hidden bg-sidebar p-6 sm:p-10">
        <img
          src={IMAGENES.hero}
          alt="Cancha de fútbol iluminada de noche"
          className="absolute inset-0 size-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-linear-to-t from-sidebar via-sidebar/60 to-transparent" />
        <Logo claro className="relative" />
        <div className="relative mt-10 max-w-lg">
          <h1 className="text-5xl font-extrabold uppercase leading-[0.95] text-sidebar-foreground sm:text-6xl lg:text-7xl">
            Tu cancha, <span className="text-primary">a un toque.</span>
          </h1>
          <p className="mt-4 text-lg text-sidebar-foreground/80">
            Reserva horarios, compra en la tienda y paga sin complicaciones.
          </p>
          <ul className="mt-6 hidden gap-3 text-sm text-sidebar-foreground/85 sm:grid">
            <li className="flex items-center gap-2">
              <CalendarCheck className="size-5 text-primary" /> Horarios disponibles en tiempo real
            </li>
            <li className="flex items-center gap-2">
              <ShoppingBag className="size-5 text-primary" /> Tienda con bebidas, snacks y artículos
              deportivos
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" /> Pagos revisados por el administrador
            </li>
          </ul>
        </div>
      </section>

      {/* Formularios */}
      <section className="flex items-center justify-center bg-background px-4 py-8 sm:px-8">
        <div className="w-full max-w-md">
          <h2 className="text-4xl font-bold uppercase">{TITULOS[vista].titulo}</h2>
          <p className="mt-1 text-muted-foreground">{TITULOS[vista].descripcion}</p>

          {vista === "ingresar" ? (
            <form onSubmit={alIngresar} className="mt-6 space-y-4">
              <div>
                <p className="mb-1.5 text-sm font-medium">Perfil</p>
                <div className="grid grid-cols-2 gap-2">
                  {perfiles.map((p) => (
                    <Button
                      key={p.rol}
                      type="button"
                      onClick={() => elegirPerfil(p.rol)}
                      aria-pressed={perfil === p.rol}
                      variant="outline"
                      className={cn(
                        "h-auto flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition-colors",
                        perfil === p.rol
                          ? "border-primary bg-primary/12 text-accent-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-primary/50",
                      )}
                    >
                      <p.icono className="size-5" /> {p.etiqueta}
                    </Button>
                  ))}
                </div>
              </div>

              <Campo
                etiqueta="Correo electrónico"
                id="correo"
                type="email"
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tu@correo.com"
              />

              <Campo
                etiqueta="Contraseña"
                id="contrasena"
                type="password"
                autoComplete="current-password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
              />

              <Button
                type="submit"
                size="lg"
                className="w-full text-base font-bold"
                disabled={!listo}
              >
                Ingresar
              </Button>

              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <button
                  type="button"
                  className="font-semibold text-accent-foreground hover:underline"
                  onClick={() => setVista("recuperar")}
                >
                  Olvidé mi contraseña
                </button>
                <button
                  type="button"
                  className="font-semibold text-accent-foreground hover:underline"
                  onClick={() => setVista("registro")}
                >
                  Crear una cuenta
                </button>
              </div>

              {/* Credenciales de demostración para probar los dos perfiles */}
              <div className="tarjeta p-4">
                <p className="text-sm font-bold">Credenciales de demostración</p>
                <p className="text-xs text-muted-foreground">
                  Toca una para rellenar el formulario.
                </p>
                <div className="mt-3 space-y-2">
                  {perfiles.map((p) => (
                    <button
                      key={p.rol}
                      type="button"
                      onClick={() => elegirPerfil(p.rol)}
                      className="flex w-full items-center gap-3 rounded-xl bg-muted px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                    >
                      <p.icono className="size-5 shrink-0 text-accent-foreground" />
                      <span className="min-w-0">
                        <span className="block font-semibold">{p.etiqueta}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {CREDENCIALES_DEMO[p.rol].correo} · {CREDENCIALES_DEMO[p.rol].contrasena}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : null}

          {vista === "registro" ? (
            <form onSubmit={alRegistrar} className="mt-6 space-y-4">
              <Campo
                etiqueta="Nombres y apellidos"
                id="reg-nombre"
                autoComplete="name"
                value={registro.nombre}
                onChange={(e) => setRegistro({ ...registro, nombre: e.target.value })}
              />

              <Campo
                etiqueta="Correo electrónico"
                id="reg-correo"
                type="email"
                autoComplete="email"
                value={registro.correo}
                onChange={(e) => setRegistro({ ...registro, correo: e.target.value })}
              />

              <Campo
                etiqueta="Número de teléfono"
                id="reg-telefono"
                type="tel"
                autoComplete="tel"
                value={registro.telefono}
                onChange={(e) => setRegistro({ ...registro, telefono: e.target.value })}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta="Contraseña"
                  id="reg-contrasena"
                  type="password"
                  autoComplete="new-password"
                  value={registro.contrasena}
                  onChange={(e) => setRegistro({ ...registro, contrasena: e.target.value })}
                />

                <Campo
                  etiqueta="Confirmar contraseña"
                  id="reg-confirmar"
                  type="password"
                  autoComplete="new-password"
                  value={registro.confirmar}
                  onChange={(e) => setRegistro({ ...registro, confirmar: e.target.value })}
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full text-base font-bold"
                disabled={!listo}
              >
                Registrarme
              </Button>

              <button
                type="button"
                className="text-sm font-semibold text-accent-foreground hover:underline"
                onClick={() => setVista("ingresar")}
              >
                Ya tengo una cuenta
              </button>
            </form>
          ) : null}

          {vista === "recuperar" ? (
            <form onSubmit={alRecuperar} className="mt-6 space-y-4">
              <Campo
                etiqueta="Correo electrónico"
                id="rec-correo"
                type="email"
                value={correo}
                disabled={correoVerificado}
                onChange={(e) => setCorreo(e.target.value)}
              />

              {correoVerificado ? (
                <>
                  <p className="rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
                    Cuenta encontrada. Como es un prototipo no se envía un correo: define aquí tu
                    nueva contraseña.
                  </p>

                  <Campo
                    etiqueta="Nueva contraseña"
                    id="rec-nueva"
                    type="password"
                    autoComplete="new-password"
                    value={nueva}
                    onChange={(e) => setNueva(e.target.value)}
                  />

                  <Campo
                    etiqueta="Confirmar contraseña"
                    id="rec-confirmar"
                    type="password"
                    autoComplete="new-password"
                    value={confirmarNueva}
                    onChange={(e) => setConfirmarNueva(e.target.value)}
                  />
                </>
              ) : null}

              <Button
                type="submit"
                size="lg"
                className="w-full text-base font-bold"
                disabled={!listo}
              >
                {correoVerificado ? "Guardar contraseña" : "Continuar"}
              </Button>

              <button
                type="button"
                className="text-sm font-semibold text-accent-foreground hover:underline"
                onClick={() => {
                  setCorreoVerificado(false);
                  setVista("ingresar");
                }}
              >
                Volver a iniciar sesión
              </button>
            </form>
          ) : null}
        </div>
      </section>
    </div>
  );
}
