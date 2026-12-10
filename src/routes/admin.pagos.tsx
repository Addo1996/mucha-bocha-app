import { createFileRoute } from "@tanstack/react-router";
import { Eye, Wallet, Save } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EncabezadoPagina, EstadoVacio } from "@/componentes/Bloques";
import { Campo } from "@/componentes/Campo";
import { InsigniaEstado } from "@/componentes/InsigniaEstado";
import { Selector } from "@/componentes/admin/Selector";
import { RevisionPago } from "@/componentes/admin/RevisionPago";
import { useAccion, useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { actualizarConfiguracion, estadoVisiblePago } from "@/servicios/pagos";

export const Route = createFileRoute("/admin/pagos")({
  head: () =>
    cabecera(
      "Gestión de pagos",
      "Revisa comprobantes, aprueba o rechaza pagos simulados y edita los datos de demostración.",
    ),
  component: PagosAdmin,
});

// Consulta los pagos por estado; los datos de transferencia son exclusivamente de demostración.
function PagosAdmin() {
  const { datos } = useDatos();
  const accion = useAccion();
  const [filtro, setFiltro] = useState("en-revision");
  const [pagoId, setPagoId] = useState<string | null>(null);
  const [configAbierta, setConfigAbierta] = useState(false);
  const pago = datos.pagos.find((p) => p.id === pagoId);
  const pagos = datos.pagos.filter((p) => !filtro || estadoVisiblePago(p) === filtro);
  const c = datos.configuracion;
  return (
    <div>
      <EncabezadoPagina
        titulo="Gestión de pagos"
        descripcion="Transferencias y pagos QR simulados."
      >
        <Button variant="outline" onClick={() => setConfigAbierta(true)}>
          Datos de demostración
        </Button>
      </EncabezadoPagina>
      <div className="mb-5 max-w-xs">
        <Selector
          id="filtro-pago"
          etiqueta="Estado"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        >
          <option value="">Todos los pagos</option>
          <option value="en-revision">En revisión</option>
          <option value="por-pagar">Por pagar</option>
          <option value="aprobado">Aprobados</option>
          <option value="rechazado">Rechazados</option>
        </Selector>
      </div>
      {pagos.length === 0 ? (
        <EstadoVacio
          icono={Wallet}
          titulo="Sin pagos en este estado"
          descripcion="Cambia el filtro para consultar otros pagos."
        />
      ) : (
        <div className="divide-y border-y">
          {pagos.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-4 py-4">
              <div className="min-w-40 flex-1">
                <p className="font-semibold">
                  {datos.usuarios.find((u) => u.id === p.usuarioId)?.nombre}
                </p>
                <p className="text-sm text-muted-foreground">
                  {p.concepto === "reserva" ? "Reserva de cancha" : "Compra en tienda"} ·{" "}
                  {p.referencia}
                </p>
              </div>
              <p className="font-bold">{formatearMoneda(p.monto, c.moneda)}</p>
              <InsigniaEstado estado={estadoVisiblePago(p)} />
              <Button variant="outline" onClick={() => setPagoId(p.id)}>
                <Eye />
                Revisar
              </Button>
            </div>
          ))}
        </div>
      )}
      <Dialog
        open={pagoId !== null}
        onOpenChange={(a) => {
          if (!a) setPagoId(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Revisar pago</DialogTitle>
            <DialogDescription>
              La decisión actualizará la reserva o el pedido y avisará al cliente.
            </DialogDescription>
          </DialogHeader>
          {pago ? <RevisionPago pago={pago} /> : null}
        </DialogContent>
      </Dialog>
      <Dialog open={configAbierta} onOpenChange={setConfigAbierta}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Datos de transferencia de demostración</DialogTitle>
            <DialogDescription>
              No ingreses datos bancarios reales ni información sensible.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const r = accion(
                (d) =>
                  actualizarConfiguracion(d, {
                    banco: String(f.get("banco")),
                    titular: String(f.get("titular")),
                    tipoCuenta: String(f.get("tipo")),
                    numeroCuenta: String(f.get("numero")),
                  }),
                "Datos de demostración actualizados.",
              );
              if (r.ok) setConfigAbierta(false);
            }}
          >
            <Campo
              id="banco-demo"
              etiqueta="Banco ficticio"
              name="banco"
              required
              defaultValue={c.banco}
            />
            <Campo
              id="titular-demo"
              etiqueta="Titular ficticio"
              name="titular"
              required
              defaultValue={c.titular}
            />
            <Campo
              id="tipo-demo"
              etiqueta="Tipo de cuenta"
              name="tipo"
              required
              defaultValue={c.tipoCuenta}
            />
            <Campo
              id="numero-demo"
              etiqueta="Número de cuenta ficticio"
              name="numero"
              required
              defaultValue={c.numeroCuenta}
            />
            <Button type="submit">
              <Save />
              Guardar datos
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
