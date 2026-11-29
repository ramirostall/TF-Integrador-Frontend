import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api'
import {
    calcularPagoProfesional,
    crearPagoProfesional,
    listarPagosProfesional,
    modificarPagoProfesional,
    obtenerPagoProfesionalPorId,
    recalcularPagoProfesional,
} from '../pagoProfesionalService'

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

const pagoBase = {
    id: 1,
    profesionalId: 2,
    periodo: '2026-03',
    tipoEspacio: 'GIMNASIO' as const,
    horasCalculadas: '20.00',
    montoCalculado: '40000.00',
    montoConfirmado: '36000.00',
    comentario: 'Desconté 2h por enfermedad 12/03',
    estado: 'PAGADO' as const,
    fechaPago: '2026-03-31',
    confirmadoPorUsuarioId: 1,
    createdAt: '2026-03-31T00:00:00Z',
    updatedAt: '2026-03-31T00:00:00Z',
    profesional: {
        id: 2,
        nombre: 'Ana',
        apellido: 'Pérez',
        especialidad: 'Clínica médica',
        matricula: 'MP 123',
    },
    confirmadoPor: {
        id: 1,
        email: 'admin@tfi.local.com',
    },
}

const calculoBase = {
    profesionalId: 2,
    periodo: '2026-03',
    items: [
        {
            tipoEspacio: 'GIMNASIO' as const,
            horasCalculadas: '20.00',
            montoCalculado: '40000.00',
            tarifaAplicada: {
                id: 3,
                alcance: 'ESPECIALIDAD' as const,
                precioPorHora: '2000.00',
                fechaDesde: '2026-01-01',
                fechaHasta: null,
            },
            tarifasAplicadas: [
                {
                    id: 3,
                    alcance: 'ESPECIALIDAD' as const,
                    precioPorHora: '2000.00',
                    fechaDesde: '2026-01-01',
                    fechaHasta: null,
                },
            ],
            detalle: [],
            observaciones: [],
        },
    ],
}

describe('pagoProfesionalService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('calcularPagoProfesional hace GET /pagos-profesional/calculo', async () => {
        mockedApi.get.mockResolvedValue(response(calculoBase))
        const filtros = {
            profesionalId: 2,
            periodo: '2026-03',
            tipoEspacio: 'GIMNASIO' as const,
        }

        await expect(calcularPagoProfesional(filtros)).resolves.toEqual(
            calculoBase,
        )
        expect(mockedApi.get).toHaveBeenCalledWith(
            '/pagos-profesional/calculo',
            { params: filtros },
        )
    })

    it('listarPagosProfesional hace GET /pagos-profesional', async () => {
        mockedApi.get.mockResolvedValue(response([pagoBase]))

        await expect(listarPagosProfesional()).resolves.toEqual([pagoBase])
        expect(mockedApi.get).toHaveBeenCalledWith('/pagos-profesional', {
            params: undefined,
        })
    })

    it('listarPagosProfesional envia filtros como query params', async () => {
        mockedApi.get.mockResolvedValue(response([pagoBase]))
        const filtros = {
            profesionalId: 2,
            periodo: '2026-03',
            tipoEspacio: 'GIMNASIO' as const,
        }

        await expect(listarPagosProfesional(filtros)).resolves.toEqual([
            pagoBase,
        ])
        expect(mockedApi.get).toHaveBeenCalledWith('/pagos-profesional', {
            params: filtros,
        })
    })

    it('obtenerPagoProfesionalPorId hace GET /pagos-profesional/:id', async () => {
        mockedApi.get.mockResolvedValue(response(pagoBase))

        await expect(obtenerPagoProfesionalPorId(1)).resolves.toEqual(pagoBase)
        expect(mockedApi.get).toHaveBeenCalledWith('/pagos-profesional/1')
    })

    it('crearPagoProfesional hace POST /pagos-profesional', async () => {
        const payload = {
            profesionalId: 2,
            periodo: '2026-03',
            tipoEspacio: 'GIMNASIO' as const,
            horasCalculadas: '20.00',
            montoCalculado: '40000.00',
            montoConfirmado: '36000.00',
            comentario: 'Desconté 2h por enfermedad 12/03',
            fechaPago: '2026-03-31',
        }
        mockedApi.post.mockResolvedValue(response(pagoBase))

        await expect(crearPagoProfesional(payload)).resolves.toEqual(pagoBase)
        expect(mockedApi.post).toHaveBeenCalledWith(
            '/pagos-profesional',
            payload,
        )
    })

    it('modificarPagoProfesional hace PUT /pagos-profesional/:id', async () => {
        const payload = {
            montoConfirmado: '35000.00',
            comentario: 'Ajuste adicional',
            fechaPago: '2026-04-01',
        }
        mockedApi.put.mockResolvedValue(response({ ...pagoBase, ...payload }))

        await expect(
            modificarPagoProfesional(1, payload),
        ).resolves.toMatchObject(payload)
        expect(mockedApi.put).toHaveBeenCalledWith(
            '/pagos-profesional/1',
            payload,
        )
    })

    it('recalcularPagoProfesional hace POST /pagos-profesional/:id/recalcular', async () => {
        const recalculado = {
            ...pagoBase,
            horasCalculadas: '22.00',
            montoCalculado: '44000.00',
        }
        mockedApi.post.mockResolvedValue(response(recalculado))

        await expect(recalcularPagoProfesional(1)).resolves.toEqual(recalculado)
        expect(mockedApi.post).toHaveBeenCalledWith(
            '/pagos-profesional/1/recalcular',
        )
    })
})
