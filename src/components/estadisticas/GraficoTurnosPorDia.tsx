import { useState } from 'react'
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'
import { useEstadistica } from '../../hooks/useEstadistica'
import { obtenerTurnosPorDia } from '../../services/estadisticaService'
import type { PeriodoEstadistica } from '../../types/estadistica'
import { formatearDiaCorto } from '../../utils/formato'
import {
    ALTO_GRAFICO,
    COLOR_SERIE,
    DIMENSION_INICIAL,
    ESTILO_ETIQUETA_TOOLTIP,
    ESTILO_TOOLTIP,
    TICK_EJE,
    todoEnCero,
} from './estilosGrafico'
import { TarjetaGrafico } from './TarjetaGrafico'

const PERIODOS: { valor: PeriodoEstadistica; texto: string }[] = [
    { valor: 'semana', texto: 'Semana' },
    { valor: 'mes', texto: 'Mes' },
]

export function GraficoTurnosPorDia() {
    const [periodo, setPeriodo] = useState<PeriodoEstadistica>('semana')
    const { datos, error, cargando } = useEstadistica(
        obtenerTurnosPorDia,
        periodo,
        'No se pudieron cargar los turnos por día.',
    )

    const barras = datos.map((dato) => ({
        etiqueta: formatearDiaCorto(dato.fecha),
        cantidad: dato.cantidad,
    }))

    return (
        <TarjetaGrafico
            titulo="Cantidad de turnos por día"
            descripcion={
                periodo === 'semana'
                    ? 'Semana actual (lunes a domingo)'
                    : 'Mes actual'
            }
            cargando={cargando}
            error={error}
            vacio={todoEnCero(datos)}
            acciones={
                <div
                    className="toggle-periodo"
                    role="group"
                    aria-label="Período"
                >
                    {PERIODOS.map((opcion) => (
                        <button
                            key={opcion.valor}
                            type="button"
                            aria-pressed={periodo === opcion.valor}
                            onClick={() => setPeriodo(opcion.valor)}
                        >
                            {opcion.texto}
                        </button>
                    ))}
                </div>
            }
            tabla={
                <table>
                    <thead>
                        <tr>
                            <th>Día</th>
                            <th>Turnos</th>
                        </tr>
                    </thead>
                    <tbody>
                        {barras.map((barra) => (
                            <tr key={barra.etiqueta}>
                                <td>{barra.etiqueta}</td>
                                <td>{barra.cantidad}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            }
        >
            <ResponsiveContainer
                width="100%"
                height={ALTO_GRAFICO}
                initialDimension={DIMENSION_INICIAL}
            >
                <BarChart
                    data={barras}
                    margin={{ top: 12, right: 16, bottom: 0, left: -16 }}
                >
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                        dataKey="etiqueta"
                        tick={TICK_EJE}
                        tickLine={false}
                        axisLine={{ stroke: 'var(--border)' }}
                        minTickGap={8}
                    />
                    <YAxis
                        allowDecimals={false}
                        tick={TICK_EJE}
                        tickLine={false}
                        axisLine={false}
                    />
                    <Tooltip
                        contentStyle={ESTILO_TOOLTIP}
                        labelStyle={ESTILO_ETIQUETA_TOOLTIP}
                        itemStyle={{ color: 'var(--text-h)' }}
                        cursor={{ fill: 'var(--accent-bg)' }}
                        formatter={(valor) => [valor, 'Turnos']}
                    />
                    <Bar
                        dataKey="cantidad"
                        fill={COLOR_SERIE}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={48}
                    />
                </BarChart>
            </ResponsiveContainer>
        </TarjetaGrafico>
    )
}
