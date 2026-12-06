import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { VerificarEmailPage } from '../VerificarEmailPage'
import { server } from '../../../test/mocks/server'
import { TOKEN_VERIFICACION_VALIDO } from '../../../test/mocks/handlers'

function renderPage(ruta: string) {
    return render(
        <MemoryRouter initialEntries={[ruta]}>
            <Routes>
                <Route
                    path="/verificar-email"
                    element={<VerificarEmailPage />}
                />
            </Routes>
        </MemoryRouter>,
    )
}

describe('VerificarEmailPage', () => {
    it('verifica el email con el token del enlace', async () => {
        let receivedBody: Record<string, unknown> = {}
        let llamadas = 0
        server.use(
            http.post('*/auth/verificar-email', async ({ request }) => {
                llamadas += 1
                receivedBody = (await request.json()) as Record<string, unknown>
                return HttpResponse.json({
                    mensaje:
                        'Email verificado correctamente. Ya podés iniciar sesión.',
                })
            }),
        )

        renderPage(`/verificar-email?token=${TOKEN_VERIFICACION_VALIDO}`)

        expect(screen.getByText('Verificando tu email...')).toBeInTheDocument()
        expect(
            await screen.findByText(
                'Email verificado correctamente. Ya podés iniciar sesión.',
            ),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: 'Iniciar sesión' }),
        ).toHaveAttribute('href', '/login')
        expect(receivedBody).toEqual({ token: TOKEN_VERIFICACION_VALIDO })
        expect(llamadas).toBe(1)
    })

    it('muestra el error del backend si el token es inválido o expiró', async () => {
        renderPage('/verificar-email?token=token-vencido')

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'El enlace de verificación es inválido o expiró',
        )
        expect(
            screen.getByRole('link', { name: 'restablecer tu contraseña' }),
        ).toHaveAttribute('href', '/olvidar-password')
    })

    it('muestra error sin llamar al backend si falta el token', async () => {
        let llamado = false
        server.use(
            http.post('*/auth/verificar-email', () => {
                llamado = true
                return HttpResponse.json({})
            }),
        )

        renderPage('/verificar-email')

        expect(screen.getByRole('alert')).toHaveTextContent(
            'El enlace de verificación es inválido o expiró.',
        )
        expect(llamado).toBe(false)
    })
})
