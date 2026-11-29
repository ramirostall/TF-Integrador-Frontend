import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api'
import {
    crearTarifaProfesional,
    listarTarifasProfesional,
    modificarTarifaProfesional,
    obtenerTarifaProfesionalPorId,
} from '../tarifaProfesionalService'

vi.mock('../api', () => ({
    api: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
    },
}))

const mockedApi = vi.mocked(api)

function response<T>(data: T): AxiosResponse<T> {
    return { data } as AxiosResponse<T>
}

const tarifaBase = {
    id: 1,
    alcance: 'PROFESIONAL' as const,
    especialidad: null,
    profesionalId: 2,
    tipoEspacio: 'GIMNASIO' as const,
    precioPorHora: '2000.00',
    fechaDesde: '2026-01-01',
    fechaHasta: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    profesional: {
        id: 2,
        nombre: 'Ana',
        apellido: 'Pérez',
        especialidad: 'Clínica médica',
        matricula: 'MP 123',
    },
}

describe('tarifaProfesionalService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('listarTarifasProfesional hace GET /tarifas-profesional', async () => {
        mockedApi.get.mockResolvedValue(response([tarifaBase]))

        await expect(listarTarifasProfesional()).resolves.toEqual([tarifaBase])
        expect(mockedApi.get).toHaveBeenCalledWith('/tarifas-profesional', {
            params: undefined,
        })
    })

    it('listarTarifasProfesional envia filtros como query params', async () => {
        mockedApi.get.mockResolvedValue(response([tarifaBase]))
        const filtros = {
            alcance: 'PROFESIONAL' as const,
            profesionalId: 2,
            tipoEspacio: 'GIMNASIO' as const,
            vigente: true,
        }

        await expect(listarTarifasProfesional(filtros)).resolves.toEqual([
            tarifaBase,
        ])
        expect(mockedApi.get).toHaveBeenCalledWith('/tarifas-profesional', {
            params: filtros,
        })
    })

    it('obtenerTarifaProfesionalPorId hace GET /tarifas-profesional/:id', async () => {
        mockedApi.get.mockResolvedValue(response(tarifaBase))

        await expect(obtenerTarifaProfesionalPorId(1)).resolves.toEqual(
            tarifaBase,
        )
        expect(mockedApi.get).toHaveBeenCalledWith('/tarifas-profesional/1')
    })

    it('crearTarifaProfesional hace POST /tarifas-profesional', async () => {
        const payload = {
            alcance: 'PROFESIONAL' as const,
            profesionalId: 2,
            tipoEspacio: 'GIMNASIO' as const,
            precioPorHora: '2000.00',
            fechaDesde: '2026-01-01',
            fechaHasta: null,
        }
        mockedApi.post.mockResolvedValue(
            response({ ...tarifaBase, ...payload }),
        )

        await expect(crearTarifaProfesional(payload)).resolves.toMatchObject({
            id: 1,
        })
        expect(mockedApi.post).toHaveBeenCalledWith(
            '/tarifas-profesional',
            payload,
        )
    })

    it('modificarTarifaProfesional hace PUT /tarifas-profesional/:id', async () => {
        const payload = { fechaHasta: '2026-06-30' }
        mockedApi.put.mockResolvedValue(response({ ...tarifaBase, ...payload }))

        await expect(
            modificarTarifaProfesional(1, payload),
        ).resolves.toMatchObject({ fechaHasta: '2026-06-30' })
        expect(mockedApi.put).toHaveBeenCalledWith(
            '/tarifas-profesional/1',
            payload,
        )
    })
})
