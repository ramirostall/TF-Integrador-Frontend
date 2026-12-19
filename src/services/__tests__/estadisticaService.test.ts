import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api'
import {
    obtenerCanceladosPorMes,
    obtenerProfesionalTopPorDia,
    obtenerTurnosPorDia,
    obtenerTurnosPorProfesional,
} from '../estadisticaService'

vi.mock('../api', () => ({
    api: {
        get: vi.fn(),
    },
}))

const mockedApi = vi.mocked(api)

function response<T>(data: T): AxiosResponse<T> {
    return { data } as AxiosResponse<T>
}

const rango = { desde: '2026-12-14', hasta: '2026-12-20' }

describe('estadisticaService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('obtenerCanceladosPorMes hace GET /estadisticas/cancelados-por-mes', async () => {
        const data = { ...rango, datos: [{ mes: '2026-12', cantidad: 3 }] }
        mockedApi.get.mockResolvedValue(response(data))

        await expect(obtenerCanceladosPorMes()).resolves.toEqual(data)
        expect(mockedApi.get).toHaveBeenCalledWith(
            '/estadisticas/cancelados-por-mes',
        )
    })

    it('obtenerTurnosPorDia pide la semana por defecto', async () => {
        const data = { ...rango, datos: [{ fecha: '2026-12-14', cantidad: 2 }] }
        mockedApi.get.mockResolvedValue(response(data))

        await expect(obtenerTurnosPorDia()).resolves.toEqual(data)
        expect(mockedApi.get).toHaveBeenCalledWith(
            '/estadisticas/turnos-por-dia',
            { params: { periodo: 'semana' } },
        )
    })

    it('obtenerTurnosPorDia manda el periodo mes', async () => {
        mockedApi.get.mockResolvedValue(response({ ...rango, datos: [] }))

        await obtenerTurnosPorDia('mes')

        expect(mockedApi.get).toHaveBeenCalledWith(
            '/estadisticas/turnos-por-dia',
            { params: { periodo: 'mes' } },
        )
    })

    it('obtenerProfesionalTopPorDia hace GET /estadisticas/profesional-top-por-dia', async () => {
        const data = {
            ...rango,
            datos: [{ fecha: '2026-12-14', cantidad: 0, profesional: null }],
        }
        mockedApi.get.mockResolvedValue(response(data))

        await expect(obtenerProfesionalTopPorDia()).resolves.toEqual(data)
        expect(mockedApi.get).toHaveBeenCalledWith(
            '/estadisticas/profesional-top-por-dia',
        )
    })

    it('obtenerTurnosPorProfesional hace GET /estadisticas/turnos-por-profesional', async () => {
        const data = {
            ...rango,
            datos: [
                {
                    profesional: { id: 1, nombre: 'Ana', apellido: 'Lopez' },
                    cantidad: 5,
                },
            ],
        }
        mockedApi.get.mockResolvedValue(response(data))

        await expect(obtenerTurnosPorProfesional()).resolves.toEqual(data)
        expect(mockedApi.get).toHaveBeenCalledWith(
            '/estadisticas/turnos-por-profesional',
        )
    })

    it('propaga el error del back', async () => {
        mockedApi.get.mockRejectedValue(new Error('403'))

        await expect(obtenerCanceladosPorMes()).rejects.toThrow('403')
    })
})
