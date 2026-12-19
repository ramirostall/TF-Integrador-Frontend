import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/mocks/server'
import { AsignacionesEspacioPage } from '../AsignacionesEspacioPage'

// Query string de cada GET /asignaciones-espacio que sale de la página.
let pedidos: string[] = []

function renderPage() {
    return render(
        <MemoryRouter>
            <AsignacionesEspacioPage />
        </MemoryRouter>,
    )
}

describe('AsignacionesEspacioPage', () => {
    beforeEach(() => {
        localStorage.setItem(
            'usuario',
            JSON.stringify({
                id: 1,
                email: 'admin@test.com',
                rol: 'ADMIN',
                activo: true,
            }),
        )
        pedidos = []
        server.events.on('request:start', ({ request }) => {
            const url = new URL(request.url)
            if (
                request.method === 'GET' &&
                url.pathname.endsWith('/asignaciones-espacio')
            ) {
                pedidos.push(url.search)
            }
        })
    })

    afterEach(() => {
        server.events.removeAllListeners()
    })

    it('carga y muestra asignaciones agrupadas por espacio', async () => {
        renderPage()

        expect(screen.getByText('Cargando asignaciones...')).toBeInTheDocument()
        expect(
            await screen.findByRole('heading', { name: 'Gimnasio Adelante' }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('heading', { name: 'Consultorio Atras' }),
        ).toBeInTheDocument()
        expect(screen.getByText('Lopez, Ana')).toBeInTheDocument()
    })

    it('filtra asignaciones por busqueda en el backend', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByRole('heading', { name: 'Gimnasio Adelante' })

        const input = screen.getByLabelText('Buscar asignaciones')
        await user.type(input, 'Carlos')

        await waitFor(() =>
            expect(
                screen.queryByRole('heading', { name: 'Gimnasio Adelante' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByRole('heading', { name: 'Consultorio Atras' }),
        ).toBeInTheDocument()
    })

    it('espera 300 ms sin tipear y hace una sola petición', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByRole('heading', { name: 'Gimnasio Adelante' })
        expect(pedidos).toEqual([''])

        await user.type(screen.getByLabelText('Buscar asignaciones'), 'sala')
        // Mientras se tipea todavía no salió ninguna búsqueda.
        expect(pedidos).toEqual([''])

        await waitFor(() => expect(pedidos).toEqual(['', '?busqueda=sala']))
    })

    it('borrar el texto restaura el listado completo', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByRole('heading', { name: 'Gimnasio Adelante' })

        const input = screen.getByLabelText('Buscar asignaciones')
        await user.type(input, 'Carlos')
        await waitFor(() =>
            expect(
                screen.queryByRole('heading', { name: 'Gimnasio Adelante' }),
            ).not.toBeInTheDocument(),
        )

        await user.clear(input)
        await waitFor(() =>
            expect(
                screen.getByRole('heading', { name: 'Gimnasio Adelante' }),
            ).toBeInTheDocument(),
        )
    })

    it('elimina una asignacion y la quita del listado', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true)
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Lopez, Ana')

        const fila = screen.getByText('Lopez, Ana').closest('tr')!
        await user.click(within(fila).getByRole('button', { name: 'Eliminar' }))

        expect(screen.queryByText('Lopez, Ana')).not.toBeInTheDocument()
    })

    it('muestra error cuando falla la carga', async () => {
        server.use(
            http.get('*/asignaciones-espacio', () =>
                HttpResponse.json({ mensaje: 'Fallo' }, { status: 500 }),
            ),
        )
        renderPage()

        expect(await screen.findByRole('alert')).toHaveTextContent('Fallo')
    })
})
