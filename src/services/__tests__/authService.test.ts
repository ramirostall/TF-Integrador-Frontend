import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api'
import { verificarEmail } from '../authService'

vi.mock('../api', () => ({
    api: {
        get: vi.fn(),
        post: vi.fn(),
    },
}))

const mockedApi = vi.mocked(api)

function response<T>(data: T): AxiosResponse<T> {
    return { data } as AxiosResponse<T>
}

beforeEach(() => {
    vi.clearAllMocks()
})

describe('authService.verificarEmail', () => {
    it('envía el token a /auth/verificar-email y devuelve el mensaje', async () => {
        mockedApi.post.mockResolvedValue(
            response({ mensaje: 'Email verificado correctamente.' }),
        )

        const resultado = await verificarEmail('token-123')

        expect(mockedApi.post).toHaveBeenCalledWith('/auth/verificar-email', {
            token: 'token-123',
        })
        expect(resultado).toEqual({
            mensaje: 'Email verificado correctamente.',
        })
    })
})
