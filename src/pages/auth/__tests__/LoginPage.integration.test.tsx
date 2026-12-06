import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { LoginPage } from '../LoginPage'
import { server } from '../../../test/mocks/server'

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/login']}>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/" element={<div>Pantalla inicio</div>} />
            </Routes>
        </MemoryRouter>,
    )
}

async function completarCredenciales(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Email'), 'admin@tfi.local.com')
    await user.type(screen.getByLabelText('Contraseña'), 'Password123')
}

describe('LoginPage', () => {
    it('envía el token de reCAPTCHA e inicia sesión', async () => {
        let receivedBody: Record<string, unknown> = {}
        server.use(
            http.post('*/auth/login', async ({ request }) => {
                receivedBody = (await request.json()) as Record<string, unknown>
                return HttpResponse.json({
                    token: 'jwt-prueba',
                    usuario: { id: 1, email: 'admin@tfi.local.com' },
                })
            }),
        )

        const user = userEvent.setup()
        renderPage()

        await completarCredenciales(user)
        await user.click(
            screen.getByRole('button', { name: 'Resolver captcha' }),
        )
        await user.click(screen.getByRole('button', { name: 'Ingresar' }))

        expect(await screen.findByText('Pantalla inicio')).toBeInTheDocument()
        expect(receivedBody).toEqual({
            email: 'admin@tfi.local.com',
            password: 'Password123',
            recaptchaToken: 'token-prueba',
        })
        expect(localStorage.getItem('token')).toBe('jwt-prueba')
    })

    it('avisa que falta confirmar el email cuando el backend responde 403', async () => {
        server.use(
            http.post('*/auth/login', () =>
                HttpResponse.json(
                    {
                        mensaje:
                            'Tenés que confirmar tu email antes de iniciar sesión. Revisá tu casilla de correo.',
                    },
                    { status: 403 },
                ),
            ),
        )

        const user = userEvent.setup()
        renderPage()

        await completarCredenciales(user)
        await user.click(
            screen.getByRole('button', { name: 'Resolver captcha' }),
        )
        await user.click(screen.getByRole('button', { name: 'Ingresar' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Tenés que confirmar tu email antes de iniciar sesión.',
        )
        expect(localStorage.getItem('token')).toBeNull()
    })

    it('no envía el login si no se completó el reCAPTCHA', async () => {
        let llamado = false
        server.use(
            http.post('*/auth/login', () => {
                llamado = true
                return HttpResponse.json({}, { status: 200 })
            }),
        )

        const user = userEvent.setup()
        renderPage()

        await completarCredenciales(user)
        await user.click(screen.getByRole('button', { name: 'Ingresar' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Completá el reCAPTCHA',
        )
        expect(llamado).toBe(false)
    })

    it('muestra el error del backend y pide resolver el captcha de nuevo', async () => {
        server.use(
            http.post('*/auth/login', () =>
                HttpResponse.json(
                    { mensaje: 'reCAPTCHA inválido, intentá nuevamente' },
                    { status: 400 },
                ),
            ),
        )

        const user = userEvent.setup()
        renderPage()

        await completarCredenciales(user)
        await user.click(
            screen.getByRole('button', { name: 'Resolver captcha' }),
        )
        await user.click(screen.getByRole('button', { name: 'Ingresar' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'reCAPTCHA inválido, intentá nuevamente',
        )

        // El token se descarta tras el error: un nuevo intento exige resolverlo.
        await user.click(screen.getByRole('button', { name: 'Ingresar' }))
        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Completá el reCAPTCHA',
        )
    })
})
