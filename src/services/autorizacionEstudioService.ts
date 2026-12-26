import { api } from './api'
import type {
    ActualizarAutorizacionEstudio,
    AutorizacionEstudio,
    CrearAutorizacionEstudio,
    VigenciaAutorizacion,
} from '../types/estudio'

export async function listarAutorizaciones(
    busqueda?: string,
): Promise<AutorizacionEstudio[]> {
    const respuesta = await api.get<AutorizacionEstudio[]>(
        '/autorizacionestudios',
        { params: busqueda ? { busqueda } : {} },
    )
    return respuesta.data
}

export async function obtenerAutorizacionPorId(
    id: number,
): Promise<AutorizacionEstudio> {
    const respuesta = await api.get<AutorizacionEstudio>(
        `/autorizacionestudios/${id}`,
    )
    return respuesta.data
}

export async function verificarVigencia(
    id: number,
): Promise<VigenciaAutorizacion> {
    const respuesta = await api.get<VigenciaAutorizacion>(
        `/autorizacionestudios/${id}/vigencia`,
    )
    return respuesta.data
}

export async function crearAutorizacion(
    datos: CrearAutorizacionEstudio,
): Promise<AutorizacionEstudio> {
    const respuesta = await api.post<AutorizacionEstudio>(
        '/autorizacionestudios',
        datos,
    )
    return respuesta.data
}

export async function revocarAutorizacion(
    id: number,
): Promise<AutorizacionEstudio> {
    const respuesta = await api.patch<AutorizacionEstudio>(
        `/autorizacionestudios/${id}/revocar`,
    )
    return respuesta.data
}

export async function actualizarAutorizacion(
    id: number,
    datos: ActualizarAutorizacionEstudio,
): Promise<AutorizacionEstudio> {
    const respuesta = await api.put<AutorizacionEstudio>(
        `/autorizacionestudios/${id}`,
        datos,
    )
    return respuesta.data
}

export async function eliminarAutorizacion(id: number): Promise<void> {
    await api.delete(`/autorizacionestudios/${id}`)
}
