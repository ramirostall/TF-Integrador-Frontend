import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { UsuariosPage } from '../UsuariosPage'
import { server } from '../../../test/mocks/server'
import { capturarDescargas, leerCsv } from '../../../test/descargas'

// Query string de cada GET /usuarios que sale de la página.
let pedidos: string[] = []

beforeEach(() => {
    pedidos = []
    server.events.on('request:start', ({ request }) => {
        const url = new URL(request.url)
        if (request.method === 'GET' && url.pathname.endsWith('/usuarios')) {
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
            <UsuariosPage />
        </MemoryRouter>,
    )
}

describe('UsuariosPage', () => {
    it('carga y muestra el listado de usuarios', async () => {
        renderPage()

        expect(screen.getByText('Cargando usuarios...')).toBeInTheDocument()
        expect(await screen.findByText('admin@test.com')).toBeInTheDocument()
        expect(screen.getByText('pro@test.com')).toBeInTheDocument()
        expect(screen.getByText('paciente@test.com')).toBeInTheDocument()
    })

    it('busca en el backend por email, rol o estado', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('admin@test.com')

        const input = screen.getByLabelText('Buscar usuarios')
        await user.type(input, 'admin')
        await waitFor(() =>
            expect(screen.queryByText('pro@test.com')).not.toBeInTheDocument(),
        )
        expect(screen.getByText('admin@test.com')).toBeInTheDocument()

        await user.clear(input)
        await user.type(input, 'inactivo')
        await waitFor(() =>
            expect(
                screen.queryByText('admin@test.com'),
            ).not.toBeInTheDocument(),
        )
        expect(screen.getByText('paciente@test.com')).toBeInTheDocument()
    })

    it('espera 300 ms sin tipear y hace una sola petición', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('admin@test.com')
        expect(pedidos).toEqual([''])

        await user.type(screen.getByLabelText('Buscar usuarios'), 'pro')
        // Mientras se tipea todavía no salió ninguna búsqueda.
        expect(pedidos).toEqual([''])

        await waitFor(() =>
            expect(
                screen.queryByText('admin@test.com'),
            ).not.toBeInTheDocument(),
        )
        expect(pedidos).toEqual(['', '?busqueda=pro'])
    })

    it('una búsqueda sin resultados mantiene visible el buscador', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('admin@test.com')

        const input = screen.getByLabelText('Buscar usuarios')
        await user.type(input, 'nadie')

        expect(
            await screen.findByText('No se encontraron usuarios para «nadie».'),
        ).toBeInTheDocument()
        expect(input).toHaveValue('nadie')
    })

    it('pagina los resultados cuando hay más de 10 usuarios', async () => {
        const muchos = Array.from({ length: 12 }, (_, i) => ({
            id: i + 1,
            email: `user${i + 1}@test.com`,
            rol: 'PROFESIONAL' as const,
            activo: true,
        }))
        server.use(http.get('*/usuarios', () => HttpResponse.json(muchos)))

        const user = userEvent.setup()
        renderPage()
        await screen.findByText('user1@test.com')

        expect(
            screen.getByText(/Mostrando 1 - 10 de 12 resultados/),
        ).toBeInTheDocument()
        expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()
        expect(screen.queryByText('user11@test.com')).not.toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Siguiente' }))
        expect(await screen.findByText('user11@test.com')).toBeInTheDocument()
        expect(screen.queryByText('user1@test.com')).not.toBeInTheDocument()
    })

    it('desactiva y reactiva un usuario mostrando mensajes', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('admin@test.com')

        const filaAdmin = screen.getByText('admin@test.com').closest('tr')!
        const btnDesactivar = within(filaAdmin).getByRole('button', {
            name: 'Desactivar',
        })
        await user.click(btnDesactivar)

        expect(
            await screen.findByText('Usuario desactivado correctamente.'),
        ).toBeInTheDocument()
        expect(within(filaAdmin).getByText('Inactivo')).toBeInTheDocument()
        expect(
            within(filaAdmin).getByRole('button', { name: 'Reactivar' }),
        ).toBeInTheDocument()

        await user.click(
            within(filaAdmin).getByRole('button', { name: 'Reactivar' }),
        )
        expect(
            await screen.findByText('Usuario reactivado correctamente.'),
        ).toBeInTheDocument()
        expect(within(filaAdmin).getByText('Activo')).toBeInTheDocument()
    })

    it('muestra error cuando falla la carga', async () => {
        server.use(
            http.get('*/usuarios', () =>
                HttpResponse.json({ mensaje: 'Fallo' }, { status: 500 }),
            ),
        )
        renderPage()

        expect(await screen.findByRole('alert')).toHaveTextContent('Fallo')
    })

    it('muestra estado vacío cuando no hay usuarios', async () => {
        server.use(http.get('*/usuarios', () => HttpResponse.json([])))
        renderPage()
        expect(
            await screen.findByText('No hay usuarios registrados.'),
        ).toBeInTheDocument()
    })

    describe('exportar CSV', () => {
        it('exporta todos los usuarios con el estado legible', async () => {
            const descargas = capturarDescargas()
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('admin@test.com')

            await user.click(
                screen.getByRole('button', { name: 'Exportar CSV' }),
            )

            const descarga = await descargas.ultima()
            expect(descarga.nombreArchivo).toBe('usuarios.csv')
            expect(leerCsv(descarga.contenido)).toEqual([
                ['ID', 'Email', 'Rol', 'Estado'],
                ['1', 'admin@test.com', 'ADMIN', 'Activo'],
                ['2', 'pro@test.com', 'PROFESIONAL', 'Activo'],
                ['3', 'paciente@test.com', 'PACIENTE', 'Inactivo'],
            ])
        })

        it('exporta solo los resultados de la búsqueda', async () => {
            const descargas = capturarDescargas()
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('admin@test.com')

            await user.type(
                screen.getByLabelText('Buscar usuarios'),
                'inactivo',
            )
            await waitFor(() =>
                expect(
                    screen.queryByText('admin@test.com'),
                ).not.toBeInTheDocument(),
            )
            await user.click(
                screen.getByRole('button', { name: 'Exportar CSV' }),
            )

            expect(leerCsv((await descargas.ultima()).contenido)).toEqual([
                ['ID', 'Email', 'Rol', 'Estado'],
                ['3', 'paciente@test.com', 'PACIENTE', 'Inactivo'],
            ])
        })

        it('no exporta nada si la búsqueda no trae resultados', async () => {
            const descargas = capturarDescargas()
            const user = userEvent.setup()
            renderPage()
            await screen.findByText('admin@test.com')

            await user.type(screen.getByLabelText('Buscar usuarios'), 'zzz')
            await screen.findByText('No se encontraron usuarios para «zzz».')

            const boton = screen.getByRole('button', { name: 'Exportar CSV' })
            expect(boton).toBeDisabled()
            await user.click(boton)
            expect(descargas.cantidad()).toBe(0)
        })
    })
})
