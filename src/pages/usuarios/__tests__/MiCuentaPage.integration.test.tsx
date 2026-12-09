import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { MiCuentaPage } from '../MiCuentaPage'
import { server } from '../../../test/mocks/server'

const cuenta = { id: 1, email: 'admin@test.com', rol: 'ADMIN', activo: true }

function renderPage() {
    return render(
        <MemoryRouter>
            <MiCuentaPage />
        </MemoryRouter>,
    )
}

describe('MiCuentaPage', () => {
    let receivedBody: Record<string, unknown> | null

    beforeEach(() => {
        receivedBody = null
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(cuenta)),
            http.put('*/usuarios/:id', async ({ request }) => {
                receivedBody = (await request.json()) as Record<string, unknown>
                return HttpResponse.json({
                    ...cuenta,
                    email: receivedBody.email ?? cuenta.email,
                })
            }),
        )
    })

    it('pide la contraseña actual antes de enviar cambios', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.type(
            await screen.findByLabelText('Nueva contraseña'),
            'NuevaPassword123',
        )
        await user.click(
            screen.getByRole('button', { name: 'Guardar cambios' }),
        )

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Ingresá tu contraseña actual',
        )
        expect(receivedBody).toBeNull()
    })

    it('envía la contraseña actual junto con los cambios', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.type(
            await screen.findByLabelText('Nueva contraseña'),
            'NuevaPassword123',
        )
        await user.type(
            screen.getByLabelText('Contraseña actual'),
            'Password123',
        )
        await user.click(
            screen.getByRole('button', { name: 'Guardar cambios' }),
        )

        expect(
            await screen.findByText('Cuenta actualizada correctamente.'),
        ).toBeInTheDocument()
        expect(receivedBody).toEqual({
            password: 'NuevaPassword123',
            passwordActual: 'Password123',
        })
        expect(screen.getByLabelText('Contraseña actual')).toHaveValue('')
    })

    it('avisa que hay que confirmar el nuevo email', async () => {
        const user = userEvent.setup()
        renderPage()

        const email = await screen.findByLabelText('Email')
        await user.clear(email)
        await user.type(email, 'nuevo@test.com')
        await user.type(
            screen.getByLabelText('Contraseña actual'),
            'Password123',
        )
        await user.click(
            screen.getByRole('button', { name: 'Guardar cambios' }),
        )

        expect(
            await screen.findByText(
                /Te enviamos un email a nuevo@test.com para confirmar la nueva dirección/,
            ),
        ).toBeInTheDocument()
        expect(receivedBody).toEqual({
            email: 'nuevo@test.com',
            passwordActual: 'Password123',
        })
    })

    it('muestra el error del backend si la contraseña actual es incorrecta', async () => {
        server.use(
            http.put('*/usuarios/:id', () =>
                HttpResponse.json(
                    { mensaje: 'La contraseña actual es incorrecta' },
                    { status: 400 },
                ),
            ),
        )

        const user = userEvent.setup()
        renderPage()

        const email = await screen.findByLabelText('Email')
        await user.clear(email)
        await user.type(email, 'nuevo@test.com')
        await user.type(screen.getByLabelText('Contraseña actual'), 'otra')
        await user.click(
            screen.getByRole('button', { name: 'Guardar cambios' }),
        )

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'La contraseña actual es incorrecta',
        )
    })
})
