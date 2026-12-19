import {
    Bar,
    BarChart,
    CartesianGrid,
    LabelList,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'
import { useEstadistica } from '../../hooks/useEstadistica'
import { obtenerProfesionalTopPorDia } from '../../services/estadisticaService'
import { formatearDiaCorto, nombreCompleto } from '../../utils/formato'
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

interface BarraDia {
    etiqueta: string
    cantidad: number
    // Apellido para la etiqueta corta sobre la barra.
    apellido?: string
    // "Apellido, Nombre" para el tooltip y la tabla.
    profesional: string
}

export function GraficoProfesionalTopPorDia() {
    const { datos, error, cargando } = useEstadistica(
        obtenerProfesionalTopPorDia,
        'semana-actual',
        'No se pudo cargar el profesional con más turnos por día.',
    )

    const barras: BarraDia[] = datos.map((dato) => ({
        etiqueta: formatearDiaCorto(dato.fecha),
        cantidad: dato.cantidad,
        apellido: dato.profesional?.apellido,
        profesional: dato.profesional
            ? nombreCompleto(dato.profesional)
            : 'Sin turnos',
    }))

    return (
        <TarjetaGrafico
            titulo="Profesional con más turnos por día"
            descripcion="Semana actual (lunes a domingo)"
            cargando={cargando}
            error={error}
            vacio={todoEnCero(datos)}
            tabla={
                <table>
                    <thead>
                        <tr>
                            <th>Día</th>
                            <th>Profesional</th>
                            <th>Turnos</th>
                        </tr>
                    </thead>
                    <tbody>
                        {barras.map((barra) => (
                            <tr key={barra.etiqueta}>
                                <td>{barra.etiqueta}</td>
                                <td>{barra.profesional}</td>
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
                    margin={{ top: 24, right: 16, bottom: 0, left: -16 }}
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
                        cursor={{ fill: 'var(--accent-bg)' }}
                        formatter={(valor, _nombre, item) => [
                            `${valor} turnos`,
                            (item.payload as BarraDia).profesional,
                        ]}
                    />
                    <Bar
                        dataKey="cantidad"
                        fill={COLOR_SERIE}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={48}
                    >
                        <LabelList
                            dataKey="apellido"
                            position="top"
                            fill="var(--text-h)"
                            fontSize={12}
                        />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </TarjetaGrafico>
    )
}
