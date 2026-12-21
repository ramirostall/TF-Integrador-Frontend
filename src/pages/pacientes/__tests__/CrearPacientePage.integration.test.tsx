import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { CrearPacientePage } from '../CrearPacientePage'
import { server } from '../../../test/mocks/server'

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/pacientes/nuevo']}>
            <Routes>
                <Route
                    path="/pacientes/nuevo"
                    element={<CrearPacientePage />}
                />
                <Route
                    path="/pacientes/:id"
                    element={<div>Detalle del paciente creado</div>}
                />
            </Routes>
        </MemoryRouter>,
    )
}

async function completarFormulario(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Email'), 'nuevo@test.com')
    await user.type(screen.getByLabelText('Contraseña inicial'), 'Password123')
    await user.type(screen.getByLabelText('Nombre'), 'Lucía')
    await user.type(screen.getByLabelText('Apellido'), 'Fernández')
    await user.type(screen.getByLabelText('DNI'), '33444555')
    await user.type(screen.getByLabelText('Teléfono'), '+5491100000000')
    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1995-03-20')
    await user.type(screen.getByLabelText('Dirección'), 'Av. Alem 1253')
}

describe('CrearPacientePage', () => {
    it('crea el paciente en /pacientes/admin sin reCAPTCHA y navega a su detalle', async () => {
        let cuerpo: Record<string, unknown> = {}
        let ruta = ''
        server.use(
            http.post('*/pacientes/admin', async ({ request }) => {
                ruta = new URL(request.url).pathname
                cuerpo = (await request.json()) as Record<string, unknown>
                return HttpResponse.json({ id: 51, ...cuerpo }, { status: 201 })
            }),
        )

        const user = userEvent.setup()
        renderPage()

        expect(
            screen.queryByRole('button', { name: 'Resolver captcha' }),
        ).not.toBeInTheDocument()

        await completarFormulario(user)
        await user.click(screen.getByRole('button', { name: 'Crear paciente' }))

        expect(
            await screen.findByText('Detalle del paciente creado'),
        ).toBeInTheDocument()
        expect(ruta).toMatch(/\/pacientes\/admin$/)
        expect(cuerpo).toEqual({
            email: 'nuevo@test.com',
            password: 'Password123',
            nombre: 'Lucía',
            apellido: 'Fernández',
            dni: '33444555',
            telefono: '+5491100000000',
            fechaNacimiento: '1995-03-20',
            direccion: 'Av. Alem 1253',
        })
    })

    it('avisa que el paciente debe confirmar su email', () => {
        renderPage()

        expect(
            screen.getByText(/recibirá un email para confirmar su dirección/),
        ).toBeInTheDocument()
    })

    it('muestra el error del backend y no navega', async () => {
        server.use(
            http.post('*/pacientes/admin', () =>
                HttpResponse.json(
                    { mensaje: 'El DNI ya está registrado' },
                    { status: 409 },
                ),
            ),
        )

        const user = userEvent.setup()
        renderPage()

        await completarFormulario(user)
        await user.click(screen.getByRole('button', { name: 'Crear paciente' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'El DNI ya está registrado',
        )
        expect(
            screen.queryByText('Detalle del paciente creado'),
        ).not.toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'Crear paciente' }),
        ).toBeEnabled()
    })
})
