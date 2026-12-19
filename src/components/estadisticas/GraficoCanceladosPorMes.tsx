import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'
import { useEstadistica } from '../../hooks/useEstadistica'
import { obtenerCanceladosPorMes } from '../../services/estadisticaService'
import { formatearMes } from '../../utils/formato'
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

export function GraficoCanceladosPorMes() {
    const { datos, error, cargando } = useEstadistica(
        obtenerCanceladosPorMes,
        'ultimos-12-meses',
        'No se pudieron cargar los turnos cancelados.',
    )

    const puntos = datos.map((dato) => ({
        etiqueta: formatearMes(dato.mes),
        cantidad: dato.cantidad,
    }))

    return (
        <TarjetaGrafico
            titulo="Turnos cancelados por mes"
            descripcion="Últimos 12 meses"
            cargando={cargando}
            error={error}
            vacio={todoEnCero(datos)}
            tabla={
                <table>
                    <thead>
                        <tr>
                            <th>Mes</th>
                            <th>Cancelados</th>
                        </tr>
                    </thead>
                    <tbody>
                        {puntos.map((punto) => (
                            <tr key={punto.etiqueta}>
                                <td>{punto.etiqueta}</td>
                                <td>{punto.cantidad}</td>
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
                <LineChart
                    data={puntos}
                    margin={{ top: 12, right: 16, bottom: 0, left: -16 }}
                >
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                        dataKey="etiqueta"
                        tick={TICK_EJE}
                        tickLine={false}
                        axisLine={{ stroke: 'var(--border)' }}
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
                        cursor={{ stroke: 'var(--border)' }}
                        formatter={(valor) => [valor, 'Cancelados']}
                    />
                    <Line
                        type="monotone"
                        dataKey="cantidad"
                        stroke={COLOR_SERIE}
                        strokeWidth={2}
                        dot={{ r: 4, fill: COLOR_SERIE, strokeWidth: 0 }}
                        activeDot={{
                            r: 6,
                            stroke: 'var(--bg)',
                            strokeWidth: 2,
                        }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </TarjetaGrafico>
    )
}
