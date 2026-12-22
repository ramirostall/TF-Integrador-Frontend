import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agendasFixture } from '../../../test/mocks/fixtures'
import { server } from '../../../test/mocks/server'
import { AgendasPage } from '../AgendasPage'

// Query string de cada GET /agendas que sale de la página.
let pedidos: string[] = []

function renderPage() {
    return render(
        <MemoryRouter>
            <AgendasPage />
        </MemoryRouter>,
    )
}

describe('AgendasPage', () => {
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
            if (request.method === 'GET' && url.pathname.endsWith('/agendas')) {
                pedidos.push(url.search)
            }
        })
    })

    afterEach(() => {
        server.events.removeAllListeners()
    })

    it('carga y muestra el listado de agendas', async () => {
        renderPage()

        expect(screen.getByText('Cargando agendas...')).toBeInTheDocument()
        expect(
            await screen.findByText('LUNES', { selector: 'strong' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('MIERCOLES', { selector: 'strong' }),
        ).toBeInTheDocument()
        expect(screen.getAllByText(/Lopez, Ana/)).toHaveLength(1)
    })

    it('busca en el backend por profesional, matrícula o id', async () => {
        // Profesionales distintos para poder filtrar por texto y por id.
        const agendas = [
            {
                ...agendasFixture[0],
                id: 1,
                profesionalId: 1,
                diaSemana: 'LUNES',
                profesional: {
                    ...agendasFixture[0].profesional,
                    id: 1,
                    nombre: 'Ana',
                    apellido: 'Lopez',
                    matricula: 'AAA',
                },
            },
            {
                ...agendasFixture[0],
                id: 2,
                profesionalId: 2,
                diaSemana: 'MIERCOLES',
                profesional: {
                    ...agendasFixture[0].profesional,
                    id: 2,
                    nombre: 'Beto',
                    apellido: 'Diaz',
                    matricula: 'BBB',
                },
            },
        ]
        server.use(
            http.get('*/agendas', ({ request }) => {
                const t = (
                    new URL(request.url).searchParams.get('busqueda') ?? ''
                )
                    .trim()
                    .toLowerCase()
                return HttpResponse.json(
                    !t
                        ? agendas
                        : agendas.filter(
                              (a) =>
                                  a.profesional.nombre
                                      .toLowerCase()
                                      .includes(t) ||
                                  a.profesional.apellido
                                      .toLowerCase()
                                      .includes(t) ||
                                  a.profesional.especialidad
                                      .toLowerCase()
                                      .includes(t) ||
                                  a.profesional.matricula
                                      .toLowerCase()
                                      .includes(t) ||
                                  String(a.id) === t ||
                                  String(a.profesionalId) === t,
                          ),
                )
            }),
        )

        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })

        const input = screen.getByLabelText('Buscar agendas')

        await user.type(input, 'Diaz')
        await waitFor(() =>
            expect(
                screen.queryByText('LUNES', { selector: 'strong' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByText('MIERCOLES', { selector: 'strong' }),
        ).toBeInTheDocument()

        await user.clear(input)
        await user.type(input, '1')
        await waitFor(() =>
            expect(
                screen.queryByText('MIERCOLES', { selector: 'strong' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByText('LUNES', { selector: 'strong' }),
        ).toBeInTheDocument()
    })

    it('espera 300 ms sin tipear y hace una sola petición', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })
        expect(pedidos).toEqual([''])

        await user.type(screen.getByLabelText('Buscar agendas'), 'cardiologia')
        // Mientras se tipea todavía no salió ninguna búsqueda.
        expect(pedidos).toEqual([''])

        await waitFor(() =>
            expect(pedidos).toEqual(['', '?busqueda=cardiologia']),
        )
    })

    it('borrar el texto restaura el listado completo', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })

        const input = screen.getByLabelText('Buscar agendas')
        await user.type(input, 'zzz')
        await waitFor(() =>
            expect(
                screen.queryByText('LUNES', { selector: 'strong' }),
            ).not.toBeInTheDocument(),
        )

        await user.clear(input)
        await waitFor(() =>
            expect(
                screen.getByText('LUNES', { selector: 'strong' }),
            ).toBeInTheDocument(),
        )
        expect(
            screen.getByText('MIERCOLES', { selector: 'strong' }),
        ).toBeInTheDocument()
    })

    it('muestra mensaje cuando la búsqueda no tiene resultados', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })

        await user.type(screen.getByLabelText('Buscar agendas'), 'zzz')
        expect(
            await screen.findByText('No se encontraron agendas para «zzz».'),
        ).toBeInTheDocument()
    })

    it('filtra por día con el select', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })

        await user.selectOptions(screen.getByLabelText('Día'), 'MIERCOLES')

        await waitFor(() =>
            expect(
                screen.queryByText('LUNES', { selector: 'strong' }),
            ).not.toBeInTheDocument(),
        )
        expect(
            screen.getByText('MIERCOLES', { selector: 'strong' }),
        ).toBeInTheDocument()
    })

    it('muestra error cuando llega un día inválido', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })

        const select = screen.getByLabelText('Día')
        // Agrega una opción inválida para poder seleccionarla y cubrir el 400.
        const opcionInvalida = document.createElement('option')
        opcionInvalida.value = 'FUNDAY'
        select.appendChild(opcionInvalida)
        await user.selectOptions(select, 'FUNDAY')

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'diaSemana inválido',
        )
    })

    it('combina búsqueda con día', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })

        await user.selectOptions(screen.getByLabelText('Día'), 'LUNES')
        await waitFor(() =>
            expect(
                screen.queryByText('MIERCOLES', { selector: 'strong' }),
            ).not.toBeInTheDocument(),
        )

        await user.type(screen.getByLabelText('Buscar agendas'), 'Lopez')
        await waitFor(() =>
            expect(
                screen.getByText('LUNES', { selector: 'strong' }),
            ).toBeInTheDocument(),
        )
        expect(
            screen.queryByText('MIERCOLES', { selector: 'strong' }),
        ).not.toBeInTheDocument()
    })

    it('pagina cuando hay más de 10 profesionales', async () => {
        const muchas = Array.from({ length: 12 }, (_, i) => ({
            ...agendasFixture[0],
            id: i + 1,
            profesionalId: i + 1,
            profesional: {
                ...agendasFixture[0].profesional,
                id: i + 1,
                apellido: `Profesional ${i + 1}`,
            },
        }))
        server.use(http.get('*/agendas', () => HttpResponse.json(muchas)))

        const user = userEvent.setup()
        renderPage()
        expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Siguiente' }))
        expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument()
    })

    it('desactiva una agenda y actualiza su estado en la tarjeta', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true)
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('LUNES', { selector: 'strong' })

        const agenda = screen
            .getByText('LUNES', { selector: 'strong' })
            .closest('li')!
        await user.click(
            within(agenda).getByRole('button', { name: 'Desactivar' }),
        )

        expect(await within(agenda).findByText('Inactiva')).toBeInTheDocument()
        expect(
            within(agenda).queryByRole('button', { name: 'Desactivar' }),
        ).not.toBeInTheDocument()
    })

    it('muestra error cuando falla la carga', async () => {
        server.use(
            http.get('*/agendas', () =>
                HttpResponse.json({ mensaje: 'Fallo' }, { status: 500 }),
            ),
        )
        renderPage()

        expect(await screen.findByRole('alert')).toHaveTextContent('Fallo')
    })

    it('muestra estado vacío cuando no hay agendas', async () => {
        server.use(http.get('*/agendas', () => HttpResponse.json([])))
        renderPage()

        expect(
            await screen.findByText('No hay agendas registradas.'),
        ).toBeInTheDocument()
    })
})
