import {
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from 'recharts'
import { useEstadistica } from '../../hooks/useEstadistica'
import { obtenerTurnosPorProfesional } from '../../services/estadisticaService'
import type { TurnosPorProfesional } from '../../types/estadistica'
import { nombreCompleto } from '../../utils/formato'
import {
    ALTO_GRAFICO,
    COLORES_CATEGORICOS,
    COLOR_OTROS,
    DIMENSION_INICIAL,
    ESTILO_TOOLTIP,
    todoEnCero,
} from './estilosGrafico'
import { TarjetaGrafico } from './TarjetaGrafico'

interface Porcion {
    clave: string
    nombre: string
    cantidad: number
    color: string
}

// Arma las porciones de la torta. Si hay más profesionales que colores, los
// de menos turnos se juntan en "Otros". El color se asigna por id de
// profesional (no por posición en el ranking) para que cada uno conserve su
// color aunque cambie el orden.
function armarPorciones(datos: TurnosPorProfesional[]): Porcion[] {
    const conTurnos = datos
        .filter((dato) => dato.cantidad > 0)
        .sort((a, b) => b.cantidad - a.cantidad)
    const maximo = COLORES_CATEGORICOS.length
    const visibles =
        conTurnos.length > maximo ? conTurnos.slice(0, maximo - 1) : conTurnos
    const resto = conTurnos.slice(visibles.length)

    const idsOrdenados = visibles
        .map((dato) => dato.profesional.id)
        .sort((a, b) => a - b)

    const porciones: Porcion[] = visibles.map((dato) => ({
        clave: String(dato.profesional.id),
        nombre: nombreCompleto(dato.profesional),
        cantidad: dato.cantidad,
        color: COLORES_CATEGORICOS[idsOrdenados.indexOf(dato.profesional.id)],
    }))

    if (resto.length > 0) {
        porciones.push({
            clave: 'otros',
            nombre: `Otros (${resto.length})`,
            cantidad: resto.reduce((total, dato) => total + dato.cantidad, 0),
            color: COLOR_OTROS,
        })
    }

    return porciones
}

function porcentaje(cantidad: number, total: number): string {
    return `${Math.round((cantidad / total) * 100)}%`
}

export function GraficoTurnosPorProfesional() {
    const { datos, error, cargando } = useEstadistica(
        obtenerTurnosPorProfesional,
        'mes-actual',
        'No se pudo cargar la distribución de turnos por profesional.',
    )

    const porciones = armarPorciones(datos)
    const total = porciones.reduce(
        (suma, porcion) => suma + porcion.cantidad,
        0,
    )

    return (
        <TarjetaGrafico
            titulo="Distribución de turnos por profesional"
            descripcion="Mes actual"
            cargando={cargando}
            error={error}
            vacio={todoEnCero(datos)}
            tabla={
                <table>
                    <thead>
                        <tr>
                            <th>Profesional</th>
                            <th>Turnos</th>
                            <th>%</th>
                        </tr>
                    </thead>
                    <tbody>
                        {porciones.map((porcion) => (
                            <tr key={porcion.clave}>
                                <td>{porcion.nombre}</td>
                                <td>{porcion.cantidad}</td>
                                <td>{porcentaje(porcion.cantidad, total)}</td>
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
                <PieChart>
                    <Pie
                        data={porciones}
                        dataKey="cantidad"
                        nameKey="nombre"
                        innerRadius={0}
                        outerRadius="80%"
                        stroke="var(--bg)"
                        strokeWidth={2}
                        isAnimationActive={false}
                    >
                        {porciones.map((porcion) => (
                            <Cell key={porcion.clave} fill={porcion.color} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={ESTILO_TOOLTIP}
                        itemStyle={{ color: 'var(--text-h)' }}
                        formatter={(valor, nombre) => [
                            `${valor} turnos (${porcentaje(Number(valor), total)})`,
                            nombre,
                        ]}
                    />
                    <Legend
                        layout="vertical"
                        align="right"
                        verticalAlign="middle"
                        iconType="circle"
                        formatter={(nombre) => (
                            <span className="leyenda-texto">{nombre}</span>
                        )}
                    />
                </PieChart>
            </ResponsiveContainer>
        </TarjetaGrafico>
    )
}
