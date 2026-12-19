import { api } from './api'
import type {
    CanceladosPorMes,
    PeriodoEstadistica,
    ProfesionalTopPorDia,
    RespuestaEstadistica,
    TurnosPorDia,
    TurnosPorProfesional,
} from '../types/estadistica'

export async function obtenerCanceladosPorMes(): Promise<
    RespuestaEstadistica<CanceladosPorMes>
> {
    const respuesta = await api.get<RespuestaEstadistica<CanceladosPorMes>>(
        '/estadisticas/cancelados-por-mes',
    )
    return respuesta.data
}

export async function obtenerTurnosPorDia(
    periodo: PeriodoEstadistica = 'semana',
): Promise<RespuestaEstadistica<TurnosPorDia>> {
    const respuesta = await api.get<RespuestaEstadistica<TurnosPorDia>>(
        '/estadisticas/turnos-por-dia',
        { params: { periodo } },
    )
    return respuesta.data
}

export async function obtenerProfesionalTopPorDia(): Promise<
    RespuestaEstadistica<ProfesionalTopPorDia>
> {
    const respuesta = await api.get<RespuestaEstadistica<ProfesionalTopPorDia>>(
        '/estadisticas/profesional-top-por-dia',
    )
    return respuesta.data
}

export async function obtenerTurnosPorProfesional(): Promise<
    RespuestaEstadistica<TurnosPorProfesional>
> {
    const respuesta = await api.get<RespuestaEstadistica<TurnosPorProfesional>>(
        '/estadisticas/turnos-por-profesional',
    )
    return respuesta.data
}
