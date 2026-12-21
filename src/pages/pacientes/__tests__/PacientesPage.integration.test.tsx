import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PacientesPage } from '../PacientesPage'
import { server } from '../../../test/mocks/server'
import { pacientesFixture } from '../../../test/mocks/fixtures'
import { capturarDescargas, leerCsv } from '../../../test/descargas'

// Query string de cada GET /pacientes que sale de la página.
let pedidos: string[] = []

beforeEach(() => {
    pedidos = []
    server.events.on('request:start', ({ request }) => {
        const url = new URL(request.url)
        if (request.method === 'GET' && url.pathname.endsWith('/pacientes')) {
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
            <PacientesPage />
        </MemoryRouter>,
    )
}

describe('PacientesPage', () => {
    it('carga y muestra pacientes', async () => {
        renderPage()
        expect(screen.getByText('Cargando pacientes...')).toBeInTheDocument()
        expect(await screen.findByText('Ana')).toBeInTheDocument()
        expect(screen.getByText('Pérez')).toBeInTheDocument()
        expect(screen.getByText('ana@test.com')).toBeInTheDocument()
    })

    it('ofrece el alta de pacientes', () => {
        renderPage()
        expect(
            screen.getByRole('link', { name: 'Crear paciente' }),
        ).toHaveAttribute('href', '/pacientes/nuevo')
    })

    it('busca en el backend por nombre, dni o email', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Ana')

        const input = screen.getByLabelText('Buscar pacientes')
        await user.type(input, 'Juan')
        await waitFor(() =>
            expect(screen.queryByText('Pérez')).not.toBeInTheDocument(),
        )
        expect(screen.getByText('Gómez')).toBeInTheDocument()

        await user.clear(input)
        await user.type(input, '12345678')
        await waitFor(() =>
            expect(screen.queryByText('Gómez')).not.toBeInTheDocument(),
        )
        expect(screen.getByText('Pérez')).toBeInTheDocument()

        await user.clear(input)
        await user.type(input, 'juan@test')
        expect(await screen.findByText('Gómez')).toBeInTheDocument()
        expect(screen.queryByText('Pérez')).not.toBeInTheDocument()
    })

    it('espera 300 ms sin tipear y hace una sola petición', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Ana')
        expect(pedidos).toEqual([''])

        await user.type(screen.getByLabelText('Buscar pacientes'), 'Juan')
        // Mientras se tipea todavía no salió ninguna búsqueda.
        expect(pedidos).toEqual([''])

        await waitFor(() =>
            expect(screen.queryByText('Pérez')).not.toBeInTheDocument(),
        )
        expect(pedidos).toEqual(['', '?busqueda=Juan'])
    })

    it('una búsqueda sin resultados mantiene visible el buscador', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Ana')

        const input = screen.getByLabelText('Buscar pacientes')
        await user.type(input, 'zzz')

        expect(
            await screen.findByText('No se encontraron pacientes para «zzz».'),
        ).toBeInTheDocument()
        expect(input).toBeInTheDocument()
        expect(input).toHaveValue('zzz')
        expect(
            screen.getByRole('button', { name: 'Exportar CSV' }),
        ).toBeDisabled()
    })

    it('pagina resultados cuando hay más de 10', async () => {
        const muchos = Array.from({ length: 12 }, (_, i) => ({
            id: i + 1,
            usuarioId: i + 1,
            nombre: `Nombre${i + 1}`,
            apellido: `Apellido${i + 1}`,
            dni: `${10000000 + i}`,
            telefono: '123',
            fechaNacimiento: '1990-01-01',
            direccion: 'Dir',
            createdAt: '2026-01-01T00:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
            usuario: {
                id: i + 1,
                email: `p${i + 1}@test.com`,
                rol: 'PACIENTE',
                activo: true,
            },
        }))
        server.use(http.get('*/pacientes', () => HttpResponse.json(muchos)))

        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Nombre1')
        expect(
            screen.getByText(/Mostrando 1 - 10 de 12 resultados/),
        ).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Siguiente' }))
        expect(await screen.findByText('Nombre11')).toBeInTheDocument()
    })

    it('muestra error y estados vacíos', async () => {
        server.use(
            http.get('*/pacientes', () =>
                HttpResponse.json({ mensaje: 'Error carga' }, { status: 500 }),
            ),
        )
        renderPage()
        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Error carga',
        )
    })

    it('muestra mensaje cuando no hay pacientes', async () => {
        server.use(http.get('*/pacientes', () => HttpResponse.json([])))
        renderPage()
        expect(
            await screen.findByText('No hay pacientes registrados.'),
        ).toBeInTheDocument()
    })

    describe('exportar CSV', () => {
        const encabezado = [
            'ID',
            'Nombre',
            'Apellido',
            'DNI',
            'Email',
            'Teléfono',
        ]

        it('exporta todos los pacientes con sus columnas', async () => {
            const descargas = capturarDescargas()
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('Ana')

            await user.click(
                screen.getByRole('button', { name: 'Exportar CSV' }),
            )

            const descarga = await descargas.ultima()
            expect(descarga.nombreArchivo).toBe('pacientes.csv')
            expect(leerCsv(descarga.contenido)).toEqual([
                encabezado,
                ['10', 'Ana', 'Pérez', '12345678', 'ana@test.com', '123456789'],
                [
                    '11',
                    'Juan',
                    'Gómez',
                    '87654321',
                    'juan@test.com',
                    '987654321',
                ],
            ])
        })

        it('exporta solo los resultados de la búsqueda', async () => {
            const descargas = capturarDescargas()
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('Ana')

            await user.type(screen.getByLabelText('Buscar pacientes'), 'Juan')
            await waitFor(() =>
                expect(screen.queryByText('Pérez')).not.toBeInTheDocument(),
            )
            await user.click(
                screen.getByRole('button', { name: 'Exportar CSV' }),
            )

            const filas = leerCsv((await descargas.ultima()).contenido)
            expect(filas).toHaveLength(2)
            expect(filas[1]).toEqual([
                '11',
                'Juan',
                'Gómez',
                '87654321',
                'juan@test.com',
                '987654321',
            ])
        })

        it('exporta todos los resultados, no solo la página visible', async () => {
            const muchos = Array.from({ length: 12 }, (_, i) => ({
                ...pacientesFixture[0]!,
                id: i + 1,
                nombre: `Nombre${i + 1}`,
                dni: `${10000000 + i}`,
            }))
            server.use(http.get('*/pacientes', () => HttpResponse.json(muchos)))
            const descargas = capturarDescargas()
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('Nombre1')
            expect(screen.queryByText('Nombre11')).not.toBeInTheDocument()

            await user.click(
                screen.getByRole('button', { name: 'Exportar CSV' }),
            )

            const filas = leerCsv((await descargas.ultima()).contenido)
            expect(filas).toHaveLength(13)
            expect(filas.at(-1)?.[1]).toBe('Nombre12')
        })

        it('deja el email vacío si el paciente no trae la cuenta', async () => {
            const sinCuenta = { ...pacientesFixture[0]!, usuario: undefined }
            server.use(
                http.get('*/pacientes', () => HttpResponse.json([sinCuenta])),
            )
            const descargas = capturarDescargas()
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('Ana')

            await user.click(
                screen.getByRole('button', { name: 'Exportar CSV' }),
            )

            const filas = leerCsv((await descargas.ultima()).contenido)
            expect(filas[1]?.[4]).toBe('')
        })
    })
})
