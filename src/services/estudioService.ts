import { api } from './api'
import type {
    ActualizarEstudio,
    CrearEstudio,
    Estudio,
    RespuestaArchivo,
} from '../types/estudio'

export async function listarEstudios(busqueda?: string): Promise<Estudio[]> {
    const respuesta = await api.get<Estudio[]>('/estudios', {
        params: busqueda ? { busqueda } : {},
    })
    return respuesta.data
}

export async function obtenerEstudioPorId(id: number): Promise<Estudio> {
    const respuesta = await api.get<Estudio>(`/estudios/${id}`)
    return respuesta.data
}

export async function listarEstudiosPaciente(
    pacienteId: number,
    busqueda?: string,
): Promise<Estudio[]> {
    const respuesta = await api.get<Estudio[]>(
        `/estudios/paciente/${pacienteId}`,
        { params: busqueda ? { busqueda } : {} },
    )

    return respuesta.data
}

export async function crearEstudio(datos: CrearEstudio): Promise<Estudio> {
    const formData = new FormData()

    formData.append('pacienteId', String(datos.pacienteId))
    formData.append('tipo', datos.tipo)
    formData.append('fecha', datos.fecha)
    formData.append('descripcion', datos.descripcion)

    if (datos.archivo) {
        formData.append('archivo', datos.archivo)
    }

    const respuesta = await api.post<Estudio>('/estudios', formData)

    return respuesta.data
}

export async function actualizarArchivoEstudio(
    id: number,
    archivo: File,
): Promise<Estudio> {
    const formData = new FormData()
    formData.append('archivo', archivo)

    const respuesta = await api.put<Estudio>(
        `/estudios/${id}/archivo`,
        formData,
    )

    return respuesta.data
}

export async function obtenerUrlArchivo(id: number): Promise<RespuestaArchivo> {
    const respuesta = await api.get<RespuestaArchivo>(`/estudios/${id}/archivo`)
    return respuesta.data
}

export async function actualizarEstudio(
    id: number,
    datos: ActualizarEstudio,
): Promise<Estudio> {
    const respuesta = await api.put<Estudio>(`/estudios/${id}`, datos)
    return respuesta.data
}

export async function eliminarEstudio(id: number): Promise<void> {
    await api.delete(`/estudios/${id}`)
}
