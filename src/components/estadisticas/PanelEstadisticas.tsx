import { GraficoCanceladosPorMes } from './GraficoCanceladosPorMes'
import { GraficoProfesionalTopPorDia } from './GraficoProfesionalTopPorDia'
import { GraficoTurnosPorDia } from './GraficoTurnosPorDia'
import { GraficoTurnosPorProfesional } from './GraficoTurnosPorProfesional'

// Cada gráfico pide sus datos por separado: si falla uno, los demás se ven.
export function PanelEstadisticas() {
    return (
        <div className="estadisticas">
            <GraficoTurnosPorDia />
            <GraficoProfesionalTopPorDia />
            <GraficoTurnosPorProfesional />
            <GraficoCanceladosPorMes />
        </div>
    )
}
