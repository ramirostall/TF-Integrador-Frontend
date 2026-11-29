import { api } from './api'
import type {
    ActualizarTarifaProfesional,
    CrearTarifaProfesional,
    FiltrosTarifaProfesional,
    TarifaProfesional,
} from '../types/tarifaProfesional'

export async function listarTarifasProfesional(
    filtros?: FiltrosTarifaProfesional,
): Promise<TarifaProfesional[]> {
    const respuesta = await api.get<TarifaProfesional[]>(
        '/tarifas-profesional',
        { params: filtros },
    )
    return respuesta.data
}

export async function obtenerTarifaProfesionalPorId(
    id: number,
): Promise<TarifaProfesional> {
    const respuesta = await api.get<TarifaProfesional>(
        `/tarifas-profesional/${id}`,
    )
    return respuesta.data
}

export async function crearTarifaProfesional(
    datos: CrearTarifaProfesional,
): Promise<TarifaProfesional> {
    const respuesta = await api.post<TarifaProfesional>(
        '/tarifas-profesional',
        datos,
    )
    return respuesta.data
}

export async function modificarTarifaProfesional(
    id: number,
    datos: ActualizarTarifaProfesional,
): Promise<TarifaProfesional> {
    const respuesta = await api.put<TarifaProfesional>(
        `/tarifas-profesional/${id}`,
        datos,
    )
    return respuesta.data
}
