import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { profesionalesResumenFixture } from '../../../test/mocks/fixtures'
import { server } from '../../../test/mocks/server'
import { iniciarSesionComo } from '../../../test/sesion'
import { ProfesionalesPage } from '../ProfesionalesPage'

// Query string de cada GET /profesionales que sale de la página.
let pedidos: string[] = []

beforeEach(() => {
    pedidos = []
    server.events.on('request:start', ({ request }) => {
        const url = new URL(request.url)
        if (
            request.method === 'GET' &&
            url.pathname.endsWith('/profesionales')
        ) {
            pedidos.push(url.search)
        }
    })
})

afterEach(() => {
    server.events.removeAllListeners()
})

function renderPage() {
    return render(
        <MemoryRouter>
            <ProfesionalesPage />
        </MemoryRouter>,
    )
}

describe('ProfesionalesPage', () => {
    it('muestra tarjetas con nombre, apellido y especialidad', async () => {
        iniciarSesionComo('ADMIN')
        renderPage()

        expect(
            screen.getByText('Cargando profesionales...'),
        ).toBeInTheDocument()
        expect(
            await screen.findByRole('heading', { name: 'Ana Lopez' }),
        ).toBeInTheDocument()
        expect(screen.getByText('Kinesiologia')).toBeInTheDocument()
        expect(
            screen.getByRole('heading', { name: 'Carlos Ruiz' }),
        ).toBeInTheDocument()
        expect(
            screen.getAllByRole('link', { name: 'Ver detalle' }),
        ).toHaveLength(2)
        // Ya no se muestran datos sensibles en el listado.
        expect(screen.queryByText('30111222')).not.toBeInTheDocument()
    })

    it('el ADMIN ve el link para crear profesional', async () => {
        iniciarSesionComo('ADMIN')
        renderPage()
        await screen.findByRole('heading', { name: 'Ana Lopez' })

        expect(
            screen.getByRole('link', { name: 'Crear profesional' }),
        ).toHaveAttribute('href', '/profesionales/nuevo')
    })

    it.each(['PACIENTE', 'PROFESIONAL'] as const)(
        'el %s ve el listado reducido sin link de crear',
        async (rol) => {
            iniciarSesionComo(rol)
            server.use(
                http.get('*/profesionales', () =>
                    HttpResponse.json(profesionalesResumenFixture),
                ),
            )
            renderPage()

            expect(
                await screen.findByRole('heading', { name: 'Ana Lopez' }),
            ).toBeInTheDocument()
            expect(
                screen.queryByRole('link', { name: 'Crear profesional' }),
            ).not.toBeInTheDocument()
        },
    )

    it('busca en el backend por especialidad o nombre completo', async () => {
        const user = userEvent.setup()
        iniciarSesionComo('PACIENTE')
        renderPage()
        await screen.findByRole('heading', { name: 'Ana Lopez' })

        const input = screen.getByLabelText('Buscar profesionales')
        await user.type(input, 'cardio')
        await waitFor(() =>
            expect(
                screen.queryByRole('heading', { name: 'Ana Lopez' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByRole('heading', { name: 'Carlos Ruiz' }),
        ).toBeInTheDocument()

        await user.clear(input)
        await user.type(input, 'ana lopez')
        await waitFor(() =>
            expect(
                screen.queryByRole('heading', { name: 'Carlos Ruiz' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByRole('heading', { name: 'Ana Lopez' }),
        ).toBeInTheDocument()
    })

    it('el ADMIN también busca por DNI y matrícula', async () => {
        const user = userEvent.setup()
        iniciarSesionComo('ADMIN')
        renderPage()
        await screen.findByRole('heading', { name: 'Ana Lopez' })

        const input = screen.getByLabelText('Buscar profesionales')
        expect(input).toHaveAttribute(
            'placeholder',
            'Buscar por nombre, especialidad, DNI, teléfono o matrícula...',
        )

        await user.type(input, '28999888')
        await waitFor(() =>
            expect(
                screen.queryByRole('heading', { name: 'Ana Lopez' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByRole('heading', { name: 'Carlos Ruiz' }),
        ).toBeInTheDocument()

        await user.clear(input)
        await user.type(input, 'mp-1234')
        await waitFor(() =>
            expect(
                screen.queryByRole('heading', { name: 'Carlos Ruiz' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByRole('heading', { name: 'Ana Lopez' }),
        ).toBeInTheDocument()
    })

    it('espera 300 ms sin tipear y hace una sola petición', async () => {
        const user = userEvent.setup()
        iniciarSesionComo('PACIENTE')
        renderPage()
        await screen.findByRole('heading', { name: 'Ana Lopez' })
        expect(pedidos).toEqual([''])

        await user.type(screen.getByLabelText('Buscar profesionales'), 'cardio')
        // Mientras se tipea todavía no salió ninguna búsqueda.
        expect(pedidos).toEqual([''])

        await waitFor(() =>
            expect(
                screen.queryByRole('heading', { name: 'Ana Lopez' }),
            ).not.toBeInTheDocument(),
        )
        expect(pedidos).toEqual(['', '?busqueda=cardio'])
    })

    it('una búsqueda sin resultados mantiene visible el buscador', async () => {
        const user = userEvent.setup()
        iniciarSesionComo('PACIENTE')
        renderPage()
        await screen.findByRole('heading', { name: 'Ana Lopez' })

        const input = screen.getByLabelText('Buscar profesionales')
        await user.type(input, 'zzz')

        expect(
            await screen.findByText(
                'No se encontraron profesionales para «zzz».',
            ),
        ).toBeInTheDocument()
        expect(input).toBeInTheDocument()
        expect(input).toHaveValue('zzz')
        expect(
            screen.getByRole('button', { name: 'Exportar CSV' }),
        ).toBeDisabled()
    })

    it('el buscador no deja escribir más de 100 caracteres', async () => {
        iniciarSesionComo('PACIENTE')
        renderPage()
        await screen.findByRole('heading', { name: 'Ana Lopez' })

        expect(screen.getByLabelText('Buscar profesionales')).toHaveAttribute(
            'maxLength',
            '100',
        )
    })

    it('muestra el error del back', async () => {
        iniciarSesionComo('ADMIN')
        server.use(
            http.get('*/profesionales', () =>
                HttpResponse.json(
                    { mensaje: 'Error interno' },
                    { status: 500 },
                ),
            ),
        )
        renderPage()

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Error interno',
        )
    })
})
