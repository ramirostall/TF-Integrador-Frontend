// Todas las estadísticas vienen con el rango que abarcan y los datos.
export interface RespuestaEstadistica<T> {
    desde: string
    hasta: string
    datos: T[]
}

export type PeriodoEstadistica = 'semana' | 'mes'

export interface ProfesionalEstadistica {
    id: number
    nombre: string
    apellido: string
}

export interface CanceladosPorMes {
    // Formato YYYY-MM.
    mes: string
    cantidad: number
}

export interface TurnosPorDia {
    // Formato YYYY-MM-DD.
    fecha: string
    cantidad: number
}

export interface ProfesionalTopPorDia {
    fecha: string
    cantidad: number
    // null si ese día no hubo turnos.
    profesional: ProfesionalEstadistica | null
}

export interface TurnosPorProfesional {
    profesional: ProfesionalEstadistica
    cantidad: number
}
