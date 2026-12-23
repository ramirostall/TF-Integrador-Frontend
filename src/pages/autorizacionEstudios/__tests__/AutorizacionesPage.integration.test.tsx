import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AutorizacionesPage } from '../AutorizacionesPage'
import { iniciarSesionComo } from '../../../test/sesion'
import { server } from '../../../test/mocks/server'
import { autorizacionesFixture } from '../../../test/mocks/fixtures'

// Query string de cada GET /autorizacionestudios que sale de la página.
let pedidos: string[] = []

beforeEach(() => {
    pedidos = []
    server.events.on('request:start', ({ request }) => {
        const url = new URL(request.url)
        if (
            request.method === 'GET' &&
            url.pathname.endsWith('/autorizacionestudios')
        ) {
            pedidos.push(url.search)
        }
    })
})

function renderPage() {
    return render(
        <MemoryRouter>
            <AutorizacionesPage />
        </MemoryRouter>,
    )
}

describe('AutorizacionesPage', () => {
    afterEach(() => {
        localStorage.clear()
        vi.restoreAllMocks()
        server.events.removeAllListeners()
    })

    describe('como ADMIN', () => {
        beforeEach(() => {
            iniciarSesionComo('ADMIN')
        })

        it('carga y muestra el listado de autorizaciones con estudio y profesional', async () => {
            renderPage()

            expect(
                screen.getByText('Cargando autorizaciones...'),
            ).toBeInTheDocument()
            await screen.findByText('1')
            await screen.findByText('2')
            expect(screen.getByText('Radiografía de tórax')).toBeInTheDocument()
            expect(screen.getByText('Hemograma completo')).toBeInTheDocument()
            // El nombre del profesional está separado por <br> en el DOM
            expect(screen.getByText(/Ana/)).toBeInTheDocument()
            expect(screen.getByText(/Lopez/)).toBeInTheDocument()
            expect(screen.getByText(/Carlos/)).toBeInTheDocument()
            expect(screen.getByText(/Ruiz/)).toBeInTheDocument()
            expect(screen.getByText('DISPONIBLE')).toBeInTheDocument()
            expect(screen.getByText('VENCIDO')).toBeInTheDocument()
        })

        it('muestra el enlace "Nueva autorización"', async () => {
            renderPage()
            await screen.findByText('1')

            expect(
                screen.getByRole('link', { name: 'Nueva autorización' }),
            ).toBeInTheDocument()
        })

        it('el enlace "Ver" apunta al detalle de la autorización', async () => {
            renderPage()
            await screen.findByText('1')

            const enlaceVer = screen.getAllByRole('link', { name: 'Ver' })
            expect(enlaceVer[0]).toHaveAttribute('href', '/autorizaciones/1')
        })

        it('muestra "No hay autorizaciones registradas" cuando está vacío', async () => {
            server.use(
                http.get('*/autorizacionestudios', () => HttpResponse.json([])),
                http.get('*/estudios', () => HttpResponse.json([])),
            )
            renderPage()

            expect(
                await screen.findByText('No hay autorizaciones registradas.'),
            ).toBeInTheDocument()
        })

        it('muestra el error en un alert cuando falla la carga', async () => {
            server.use(
                http.get(
                    '*/autorizacionestudios',
                    () =>
                        new HttpResponse(
                            JSON.stringify({ mensaje: 'Error al cargar' }),
                            { status: 500 },
                        ),
                ),
                http.get('*/estudios', () => HttpResponse.json([])),
            )
            renderPage()

            const alerta = await screen.findByRole('alert')
            expect(alerta).toHaveTextContent('Error al cargar')
        })

        it('busca en el backend por profesional o tipo de estudio', async () => {
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('1')

            const input = screen.getByLabelText('Buscar autorizaciones')
            await user.type(input, 'Carlos')

            await waitFor(() =>
                expect(screen.queryByText(/Lopez/)).not.toBeInTheDocument(),
            )
            expect(screen.getByText(/Ruiz/)).toBeInTheDocument()

            await user.clear(input)
            await user.type(input, 'radio')
            await waitFor(() =>
                expect(screen.queryByText(/Ruiz/)).not.toBeInTheDocument(),
            )
            expect(screen.getByText('Radiografía de tórax')).toBeInTheDocument()
        })

        it('espera 300 ms sin tipear y hace una sola petición', async () => {
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('1')
            expect(pedidos).toEqual([''])

            await user.type(
                screen.getByLabelText('Buscar autorizaciones'),
                'Ruiz',
            )
            // Mientras se tipea todavía no salió ninguna búsqueda.
            expect(pedidos).toEqual([''])

            await waitFor(() =>
                expect(screen.queryByText(/Lopez/)).not.toBeInTheDocument(),
            )
            expect(pedidos).toEqual(['', '?busqueda=Ruiz'])
        })

        it('una búsqueda sin resultados mantiene visible el buscador', async () => {
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('1')

            const input = screen.getByLabelText('Buscar autorizaciones')
            await user.type(input, 'zzz')

            expect(
                await screen.findByText(
                    'No se encontraron autorizaciones para «zzz».',
                ),
            ).toBeInTheDocument()
            expect(input).toBeInTheDocument()
            expect(input).toHaveValue('zzz')
            expect(
                screen.getByRole('button', { name: 'Exportar CSV' }),
            ).toBeDisabled()
        })

        it('pagina los resultados cuando hay más de 10 autorizaciones', async () => {
            const muchas = Array.from({ length: 12 }, (_, i) => ({
                id: i + 1,
                estudioId: 1,
                profesionalId: 1,
                fechaAutorizacion: '2026-01-01',
                fechaVencimiento: '2026-07-01',
                estado: 'DISPONIBLE',
                profesional: {
                    id: 1,
                    nombre: 'Ana',
                    apellido: 'Lopez',
                    especialidad: 'Kinesiologia',
                },
            }))
            server.use(
                http.get('*/autorizacionestudios', () =>
                    HttpResponse.json(muchas),
                ),
                http.get('*/estudios', () =>
                    HttpResponse.json([
                        {
                            id: 1,
                            pacienteId: 10,
                            tipo: 'Hemograma completo',
                            fecha: '2026-02-10',
                            descripcion: 'Control',
                            archivoURL: null,
                        },
                    ]),
                ),
            )

            const user = userEvent.setup()
            renderPage()
            await screen.findByText('1')

            expect(
                screen.getByText(/Mostrando 1 - 10 de 12 resultados/),
            ).toBeInTheDocument()

            await user.click(screen.getByRole('button', { name: 'Siguiente' }))
            expect(await screen.findByText('11')).toBeInTheDocument()
        })

        it('revoca una autorización cuando se confirma', async () => {
            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
            let revocada = false
            server.use(
                http.patch('*/autorizacionestudios/:id/revocar', () => {
                    revocada = true
                    return HttpResponse.json({
                        id: 1,
                        estado: 'VENCIDO',
                    })
                }),
            )

            const user = userEvent.setup()
            renderPage()
            await screen.findByText('1')

            await user.click(screen.getByRole('button', { name: 'Revocar' }))

            expect(confirmSpy).toHaveBeenCalled()
            expect(revocada).toBe(true)
        })

        it('no revoca si se cancela la confirmación', async () => {
            const confirmSpy = vi
                .spyOn(window, 'confirm')
                .mockReturnValue(false)
            let revocada = false
            server.use(
                http.patch('*/autorizacionestudios/:id/revocar', () => {
                    revocada = true
                    return HttpResponse.json({ id: 1, estado: 'VENCIDO' })
                }),
            )

            const user = userEvent.setup()
            renderPage()
            await screen.findByText('1')

            await user.click(screen.getByRole('button', { name: 'Revocar' }))

            expect(confirmSpy).toHaveBeenCalled()
            expect(revocada).toBe(false)
        })
    })

    describe('como PACIENTE', () => {
        beforeEach(() => {
            iniciarSesionComo('PACIENTE')
        })

        it('muestra las autorizaciones que el backend devuelve para sus estudios', async () => {
            // El backend limita al paciente (id 10): solo el estudio id 1,
            // cuya autorización es la id 2 (VENCIDO).
            server.use(
                http.get('*/autorizacionestudios', () =>
                    HttpResponse.json(
                        autorizacionesFixture.filter((a) => a.estudioId === 1),
                    ),
                ),
            )
            renderPage()
            await screen.findByText('2')

            expect(screen.getByText('Hemograma completo')).toBeInTheDocument()
            expect(screen.getByText('VENCIDO')).toBeInTheDocument()
            expect(
                screen.queryByText('Radiografía de tórax'),
            ).not.toBeInTheDocument()
        })

        it('no muestra la columna Profesional', async () => {
            renderPage()
            await screen.findByText('1')

            expect(
                screen.queryByRole('columnheader', { name: 'Profesional' }),
            ).not.toBeInTheDocument()
        })
    })

    describe('como PROFESIONAL', () => {
        beforeEach(() => {
            iniciarSesionComo('PROFESIONAL')
        })

        it('carga el listado con la columna Profesional', async () => {
            renderPage()
            await screen.findByText('1')

            expect(
                screen.getByRole('columnheader', { name: 'Profesional' }),
            ).toBeInTheDocument()
            expect(screen.getByText(/Ana/)).toBeInTheDocument()
            expect(screen.getByText(/Lopez/)).toBeInTheDocument()
        })
    })
})
