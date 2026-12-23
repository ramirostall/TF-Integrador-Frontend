import type { InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { api } from '../api'

// Devuelve la petición tal como la recibiría el navegador, después de que
// Axios haya transformado el cuerpo y las cabeceras.
async function capturarPeticion(datos: unknown) {
    let peticion: InternalAxiosRequestConfig | undefined

    await api.post('/prueba', datos, {
        adapter: async (config) => {
            peticion = config
            return {
                data: null,
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
            }
        },
    })

    return peticion!
}

describe('api', () => {
    it('envía el FormData con su archivo sin convertirlo a JSON', async () => {
        const archivo = new File(['contenido'], 'estudio.pdf', {
            type: 'application/pdf',
        })
        const formData = new FormData()
        formData.append('archivo', archivo)

        const peticion = await capturarPeticion(formData)

        expect(peticion.data).toBeInstanceOf(FormData)
        expect((peticion.data as FormData).get('archivo')).toBe(archivo)
        expect(String(peticion.headers.getContentType())).not.toContain(
            'application/json',
        )
    })

    it('envía los objetos comunes como JSON', async () => {
        const peticion = await capturarPeticion({ nombre: 'Ana' })

        expect(peticion.data).toBe('{"nombre":"Ana"}')
        expect(String(peticion.headers.getContentType())).toContain(
            'application/json',
        )
    })
})
