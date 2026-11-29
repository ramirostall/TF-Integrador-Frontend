import { api } from './api'
import type {
    ActualizarPagoProfesional,
    CrearPagoProfesional,
    FiltrosCalculoPagoProfesional,
    FiltrosPagoProfesional,
    PagoProfesional,
    ResultadoCalculoPagoProfesional,
} from '../types/pagoProfesional'

export async function calcularPagoProfesional(
    filtros: FiltrosCalculoPagoProfesional,
): Promise<ResultadoCalculoPagoProfesional> {
    const respuesta = await api.get<ResultadoCalculoPagoProfesional>(
        '/pagos-profesional/calculo',
        { params: filtros },
    )
    return respuesta.data
}

export async function listarPagosProfesional(
    filtros?: FiltrosPagoProfesional,
): Promise<PagoProfesional[]> {
    const respuesta = await api.get<PagoProfesional[]>('/pagos-profesional', {
        params: filtros,
    })
    return respuesta.data
}

export async function obtenerPagoProfesionalPorId(
    id: number,
): Promise<PagoProfesional> {
    const respuesta = await api.get<PagoProfesional>(`/pagos-profesional/${id}`)
    return respuesta.data
}

export async function crearPagoProfesional(
    datos: CrearPagoProfesional,
): Promise<PagoProfesional> {
    const respuesta = await api.post<PagoProfesional>(
        '/pagos-profesional',
        datos,
    )
    return respuesta.data
}

export async function modificarPagoProfesional(
    id: number,
    datos: ActualizarPagoProfesional,
): Promise<PagoProfesional> {
    const respuesta = await api.put<PagoProfesional>(
        `/pagos-profesional/${id}`,
        datos,
    )
    return respuesta.data
}

export async function recalcularPagoProfesional(
    id: number,
): Promise<PagoProfesional> {
    const respuesta = await api.post<PagoProfesional>(
        `/pagos-profesional/${id}/recalcular`,
    )
    return respuesta.data
}
