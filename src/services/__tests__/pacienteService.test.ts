import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api'
import {
    crearPacienteComoAdmin,
    desactivarPaciente,
    eliminarPaciente,
    listarPacientes,
    modificarMiPerfil,
    modificarPaciente,
    obtenerMiPerfil,
    obtenerPacientePorId,
    reactivarPaciente,
    registrarPaciente,
} from '../pacienteService'

vi.mock('../api', () => ({
    api: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
        patch: vi.fn(),
    },
}))

const mockedApi = vi.mocked(api)

function response<T>(data: T): AxiosResponse<T> {
    return { data } as AxiosResponse<T>
}

const pacienteBase = {
    id: 1,
    usuarioId: 10,
    nombre: 'Ana',
    apellido: 'Pérez',
    dni: '12345678',
    telefono: '123456789',
    fechaNacimiento: '1990-01-01',
    direccion: 'Calle 1',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
}

describe('pacienteService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('obtenerMiPerfil hace GET /pacientes/me', async () => {
        mockedApi.get.mockResolvedValue(response(pacienteBase))
        await expect(obtenerMiPerfil()).resolves.toEqual(pacienteBase)
        expect(mockedApi.get).toHaveBeenCalledWith('/pacientes/me')
    })

    it('modificarMiPerfil hace PUT /pacientes/me con payload', async () => {
        const payload = { nombre: 'Ana Maria' }
        const data = { ...pacienteBase, ...payload }
        mockedApi.put.mockResolvedValue(response(data))

        await expect(modificarMiPerfil(payload)).resolves.toEqual(data)
        expect(mockedApi.put).toHaveBeenCalledWith('/pacientes/me', payload)
    })

    it('registrarPaciente hace POST /pacientes con payload', async () => {
        const payload = {
            email: 'nuevo@test.com',
            password: 'secret123',
            nombre: 'Ana',
            apellido: 'Pérez',
            dni: '12345678',
            telefono: '123456789',
            fechaNacimiento: '1990-01-01',
            direccion: 'Calle 1',
        }
        mockedApi.post.mockResolvedValue(
            response({ ...pacienteBase, ...payload, id: 20 }),
        )

        await expect(registrarPaciente(payload)).resolves.toMatchObject({
            id: 20,
        })
        expect(mockedApi.post).toHaveBeenCalledWith('/pacientes', payload)
    })

    it('crearPacienteComoAdmin hace POST /pacientes/admin sin reCAPTCHA', async () => {
        const payload = {
            email: 'nuevo@test.com',
            password: 'secret123',
            nombre: 'Ana',
            apellido: 'Pérez',
            dni: '12345678',
            telefono: '123456789',
            fechaNacimiento: '1990-01-01',
            direccion: 'Calle 1',
        }
        mockedApi.post.mockResolvedValue(
            response({ ...pacienteBase, ...payload, id: 21 }),
        )

        await expect(crearPacienteComoAdmin(payload)).resolves.toMatchObject({
            id: 21,
        })
        expect(mockedApi.post).toHaveBeenCalledWith('/pacientes/admin', payload)
    })

    it('listarPacientes hace GET /pacientes', async () => {
        const data = [pacienteBase]
        mockedApi.get.mockResolvedValue(response(data))
        await expect(listarPacientes()).resolves.toEqual(data)
        expect(mockedApi.get).toHaveBeenCalledWith('/pacientes', { params: {} })
    })

    it('listarPacientes manda la búsqueda como query param', async () => {
        mockedApi.get.mockResolvedValue(response([]))

        await listarPacientes('perez')

        expect(mockedApi.get).toHaveBeenCalledWith('/pacientes', {
            params: { busqueda: 'perez' },
        })
    })

    it('obtenerPacientePorId hace GET /pacientes/:id', async () => {
        mockedApi.get.mockResolvedValue(response(pacienteBase))
        await expect(obtenerPacientePorId(1)).resolves.toEqual(pacienteBase)
        expect(mockedApi.get).toHaveBeenCalledWith('/pacientes/1')
    })

    it('modificarPaciente hace PUT /pacientes/:id con payload', async () => {
        const payload = { telefono: '999' }
        const data = { ...pacienteBase, ...payload }
        mockedApi.put.mockResolvedValue(response(data))

        await expect(modificarPaciente(1, payload)).resolves.toEqual(data)
        expect(mockedApi.put).toHaveBeenCalledWith('/pacientes/1', payload)
    })

    it('desactivarPaciente hace PATCH /pacientes/:id/desactivar', async () => {
        mockedApi.patch.mockResolvedValue(response(pacienteBase))
        await expect(desactivarPaciente(1)).resolves.toEqual(pacienteBase)
        expect(mockedApi.patch).toHaveBeenCalledWith('/pacientes/1/desactivar')
    })

    it('reactivarPaciente hace PATCH /pacientes/:id/reactivar', async () => {
        mockedApi.patch.mockResolvedValue(response(pacienteBase))
        await expect(reactivarPaciente(1)).resolves.toEqual(pacienteBase)
        expect(mockedApi.patch).toHaveBeenCalledWith('/pacientes/1/reactivar')
    })

    it('eliminarPaciente hace DELETE /pacientes/:id', async () => {
        mockedApi.delete.mockResolvedValue(response(undefined))
        await expect(eliminarPaciente(1)).resolves.toBeUndefined()
        expect(mockedApi.delete).toHaveBeenCalledWith('/pacientes/1')
    })
})
