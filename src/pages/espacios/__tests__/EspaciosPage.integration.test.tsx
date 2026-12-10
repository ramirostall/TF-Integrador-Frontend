import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/mocks/server'
import { EspaciosPage } from '../EspaciosPage'

// Query string de cada GET /espacios que sale de la página.
let pedidos: string[] = []

function renderPage() {
    return render(
        <MemoryRouter>
            <EspaciosPage />
        </MemoryRouter>,
    )
}

describe('EspaciosPage', () => {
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
                url.pathname.endsWith('/espacios')
            ) {
                pedidos.push(url.search)
            }
        })
    })

    afterEach(() => {
        server.events.removeAllListeners()
    })

    it('carga y muestra el listado de espacios', async () => {
        renderPage()

        expect(screen.getByText('Cargando espacios...')).toBeInTheDocument()
        expect(await screen.findByText('Gimnasio Adelante')).toBeInTheDocument()
        expect(screen.getByText('Consultorio Atras')).toBeInTheDocument()
    })

    it('busca en el backend por nombre o id', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Gimnasio Adelante')

        const input = screen.getByLabelText('Buscar espacios')
        await user.type(input, 'Consultorio')

        await waitFor(() =>
            expect(
                screen.queryByText('Gimnasio Adelante'),
            ).not.toBeInTheDocument(),
        )
        expect(screen.getByText('Consultorio Atras')).toBeInTheDocument()

        await user.clear(input)
        await user.type(input, '1')

        await waitFor(() =>
            expect(
                screen.queryByText('Consultorio Atras'),
            ).not.toBeInTheDocument(),
        )
        expect(screen.getByText('Gimnasio Adelante')).toBeInTheDocument()
    })

    it('espera 300 ms sin tipear y hace una sola petición', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Gimnasio Adelante')
        expect(pedidos).toEqual([''])

        await user.type(screen.getByLabelText('Buscar espacios'), 'sala')
        // Mientras se tipea todavía no salió ninguna búsqueda.
        expect(pedidos).toEqual([''])

        await waitFor(() => expect(pedidos).toEqual(['', '?busqueda=sala']))
    })

    it('filtra por tipo con el select', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Gimnasio Adelante')

        await user.selectOptions(
            screen.getByLabelText('Tipo de espacio'),
            'CONSULTORIO',
        )

        await waitFor(() =>
            expect(
                screen.queryByText('Gimnasio Adelante'),
            ).not.toBeInTheDocument(),
        )
        expect(screen.getByText('Consultorio Atras')).toBeInTheDocument()
    })

    it('desactiva un espacio y actualiza la fila', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true)
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Gimnasio Adelante')

        const fila = screen.getByText('Gimnasio Adelante').closest('tr')!
        await user.click(
            within(fila).getByRole('button', { name: 'Desactivar' }),
        )

        expect(await within(fila).findByText('Inactivo')).toBeInTheDocument()
    })

    it('muestra error cuando falla la carga', async () => {
        server.use(
            http.get('*/espacios', () =>
                HttpResponse.json({ mensaje: 'Fallo' }, { status: 500 }),
            ),
        )
        renderPage()

        expect(await screen.findByRole('alert')).toHaveTextContent('Fallo')
    })

    it('muestra estado vacio cuando no hay espacios', async () => {
        server.use(http.get('*/espacios', () => HttpResponse.json([])))
        renderPage()

        expect(
            await screen.findByText('No hay espacios registrados.'),
        ).toBeInTheDocument()
    })
})
