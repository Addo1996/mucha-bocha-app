import { createFileRoute } from "@tanstack/react-router";
import { BarChart3, CalendarDays, ShoppingBag, Wallet } from "lucide-react";
import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { EncabezadoPagina, TarjetaEstadistica } from "@/componentes/Bloques";
import { Selector } from "@/componentes/admin/Selector";
import { useDatos } from "@/contexto/DatosContexto";
import { cabecera } from "@/lib/cabecera";
import { formatearMoneda } from "@/lib/formato";
import { calcularReportes } from "@/servicios/reportes";

export const Route = createFileRoute("/admin/reportes")({
  head: () =>
    cabecera(
      "Reportes del negocio",
      "Consulta ingresos, reservas y productos más vendidos con gráficos estadísticos.",
    ),
  component: ReportesAdmin,
});

// Los ingresos y productos vendidos cuentan exclusivamente pagos aprobados.
function ReportesAdmin() {
  const { datos } = useDatos();
  const [dias, setDias] = useState(7);
  const r = calcularReportes(datos, new Date(), dias);
  const moneda = datos.configuracion.moneda;
  return (
    <div className="space-y-8">
      <EncabezadoPagina
        titulo="Reportes del negocio"
        descripcion="Ingresos aprobados y actividad de las reservas."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <TarjetaEstadistica
          titulo="Ingresos totales"
          valor={formatearMoneda(r.ingresosTotales, moneda)}
          icono={Wallet}
          detalle="Acumulado de pagos aprobados"
        />
        <TarjetaEstadistica
          titulo="Ingresos por reservas"
          valor={formatearMoneda(r.ingresosReservas, moneda)}
          icono={CalendarDays}
        />
        <TarjetaEstadistica
          titulo="Ingresos de tienda"
          valor={formatearMoneda(r.ingresosVentas, moneda)}
          icono={ShoppingBag}
        />
      </div>
      <section className="border-t pt-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-2xl font-bold uppercase">Ingresos por día · USD</h2>
          <div className="w-44">
            <Selector
              id="periodo-reportes"
              etiqueta="Período del gráfico"
              value={dias}
              onChange={(e) => setDias(Number(e.target.value))}
            >
              <option value="7">Últimos 7 días</option>
              <option value="14">Últimos 14 días</option>
              <option value="30">Últimos 30 días</option>
            </Selector>
          </div>
        </div>
        <div
          className="h-72 w-full min-w-0"
          role="img"
          aria-label="Gráfico de ingresos diarios por reservas y tienda"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={r.porDia} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="dia" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: "var(--card)",
                  borderColor: "var(--border)",
                  color: "var(--foreground)",
                }}
              />
              <Legend />
              <Bar
                dataKey="ingresosReservas"
                name="Reservas (USD)"
                stackId="ingresos"
                fill="var(--chart-1)"
              />
              <Bar
                dataKey="ingresosVentas"
                name="Tienda (USD)"
                stackId="ingresos"
                fill="var(--chart-2)"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="border-t pt-6">
          <h2 className="mb-4 text-2xl font-bold uppercase">Reservas por estado</h2>
          <div className="space-y-3">
            {r.reservasPorEstado.map((e) => (
              <div key={e.estado}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
                  <p className="capitalize">{e.estado}</p>
                  <p className="font-bold">{e.cantidad}</p>
                </div>
                <progress
                  value={e.cantidad}
                  max={Math.max(datos.reservas.length, 1)}
                  className="h-2 w-full accent-primary"
                />
              </div>
            ))}
          </div>
          <h3 className="mb-3 mt-6 text-xl font-bold uppercase">Reservas por cancha</h3>
          {r.reservasPorCancha.map((c) => (
            <div key={c.cancha} className="flex justify-between gap-3 border-b py-2 text-sm">
              <span>{c.cancha}</span>
              <strong>{c.cantidad}</strong>
            </div>
          ))}
        </section>
        <section className="border-t pt-6">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold uppercase">
            <BarChart3 className="size-5" />
            Productos más vendidos
          </h2>
          {r.masVendidos.map((p, i) => (
            <div key={p.nombre} className="flex items-center gap-3 border-b py-4">
              <span className="font-display text-2xl font-bold text-muted-foreground">{i + 1}</span>
              <div className="flex-1">
                <p className="font-semibold">{p.nombre}</p>
                <p className="text-sm text-muted-foreground">{p.unidades} unidades vendidas</p>
              </div>
              <strong>{formatearMoneda(p.ingresos, moneda)}</strong>
            </div>
          ))}
          {r.masVendidos.length === 0 ? (
            <p className="text-muted-foreground">Todavía no hay compras aprobadas.</p>
          ) : null}
        </section>
      </div>
      <section className="border-t pt-6">
        <h2 className="mb-4 text-2xl font-bold uppercase">Detalle diario</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-3">Día</th>
                <th>Reservas</th>
                <th>Reservas (USD)</th>
                <th>Tienda (USD)</th>
                <th>Total (USD)</th>
              </tr>
            </thead>
            <tbody>
              {r.porDia.map((d) => (
                <tr key={d.fecha} className="border-b">
                  <td className="py-3">{d.dia}</td>
                  <td>{d.reservas}</td>
                  <td>{formatearMoneda(d.ingresosReservas, moneda)}</td>
                  <td>{formatearMoneda(d.ingresosVentas, moneda)}</td>
                  <td className="font-semibold">
                    {formatearMoneda(d.ingresosReservas + d.ingresosVentas, moneda)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
