import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import {
    calculoPagoProfesionalFixture,
    calculoPagoProfesionalSinTarifaFixture,
} from '../../../test/mocks/fixtures'
import { server } from '../../../test/mocks/server'
import { iniciarSesionComo } from '../../../test/sesion'
import { CalculoPagoProfesionalPage } from '../CalculoPagoProfesionalPage'

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/pagos-profesional/calculo']}>
            <Routes>
                <Route
                    path="/pagos-profesional/calculo"
                    element={<CalculoPagoProfesionalPage />}
                />
                <Route
                    path="/pagos-profesional/:id"
                    element={<p>Detalle pago creado</p>}
                />
            </Routes>
        </MemoryRouter>,
    )
}

async function calcular(
    user: ReturnType<typeof userEvent.setup>,
    periodo = '2026-03',
) {
    const inputPeriodo = screen.getByLabelText('Periodo')
    await user.clear(inputPeriodo)
    await user.type(inputPeriodo, periodo)
    await user.click(screen.getByRole('button', { name: 'Calcular' }))
}

describe('CalculoPagoProfesionalPage', () => {
    beforeEach(() => {
        iniciarSesionComo('ADMIN')
    })

    it('calcula ambos espacios y muestra los dos resultados', async () => {
        const user = userEvent.setup()
        renderPage()

        await waitFor(() =>
            expect(screen.getByLabelText('Profesional')).toHaveValue('1'),
        )
        await calcular(user)

        expect(
            await screen.findByRole('heading', { name: 'Gimnasio' }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('heading', { name: 'Consultorio' }),
        ).toBeInTheDocument()
        expect(screen.getByText('40000.00')).toBeInTheDocument()
        expect(screen.getByText('15000.00')).toBeInTheDocument()
        expect(screen.getByText('20.00')).toBeInTheDocument()
        expect(screen.getByText('10.00')).toBeInTheDocument()
    })

    it('envía tipoEspacio cuando se filtra por un solo espacio', async () => {
        let url = ''
        server.use(
            http.get('*/pagos-profesional/calculo', ({ request }) => {
                url = request.url
                const tipo = new URL(request.url).searchParams.get(
                    'tipoEspacio',
                )
                return HttpResponse.json({
                    ...calculoPagoProfesionalFixture,
                    items: tipo
                        ? calculoPagoProfesionalFixture.items.filter(
                              (item) => item.tipoEspacio === tipo,
                          )
                        : calculoPagoProfesionalFixture.items,
                })
            }),
        )

        const user = userEvent.setup()
        renderPage()

        await waitFor(() =>
            expect(screen.getByLabelText('Profesional')).toHaveValue('1'),
        )
        await user.selectOptions(
            screen.getByLabelText('Tipo de espacio'),
            'GIMNASIO',
        )
        await calcular(user)

        expect(
            await screen.findByRole('heading', { name: 'Gimnasio' }),
        ).toBeInTheDocument()
        expect(
            screen.queryByRole('heading', { name: 'Consultorio' }),
        ).not.toBeInTheDocument()
        expect(new URL(url).searchParams.get('tipoEspacio')).toBe('GIMNASIO')
    })

    it('muestra SIN_TARIFA con monto calculado vacío', async () => {
        server.use(
            http.get('*/pagos-profesional/calculo', () =>
                HttpResponse.json(calculoPagoProfesionalSinTarifaFixture),
            ),
        )

        const user = userEvent.setup()
        renderPage()

        await waitFor(() =>
            expect(screen.getByLabelText('Profesional')).toHaveValue('1'),
        )
        await calcular(user)

        expect(await screen.findByRole('status')).toHaveTextContent(
            'SIN_TARIFA',
        )
        expect(screen.getByText('8.00', { selector: 'dd' })).toBeInTheDocument()
    })

    it('confirma el pago con POST y navega al detalle', async () => {
        let cuerpo: Record<string, unknown> | undefined
        server.use(
            http.post('*/pagos-profesional', async ({ request }) => {
                cuerpo = (await request.json()) as Record<string, unknown>
                return HttpResponse.json(
                    { id: 99, estado: 'PAGADO' },
                    { status: 201 },
                )
            }),
        )

        const user = userEvent.setup()
        renderPage()

        await waitFor(() =>
            expect(screen.getByLabelText('Profesional')).toHaveValue('1'),
        )
        await calcular(user)
        await screen.findByRole('heading', { name: 'Gimnasio' })

        await user.clear(screen.getAllByLabelText('Monto confirmado')[0])
        await user.type(
            screen.getAllByLabelText('Monto confirmado')[0],
            '39000',
        )
        await user.type(screen.getAllByLabelText('Comentario')[0], 'Ajuste')
        await user.click(
            screen.getAllByRole('button', { name: 'Confirmar pago' })[0],
        )

        expect(
            await screen.findByText('Detalle pago creado'),
        ).toBeInTheDocument()
        expect(cuerpo).toMatchObject({
            profesionalId: 1,
            periodo: '2026-03',
            tipoEspacio: 'GIMNASIO',
            horasCalculadas: '20.00',
            montoCalculado: '40000.00',
            montoConfirmado: '39000',
            comentario: 'Ajuste',
            fechaPago: '2026-03-31',
        })
    })

    it('un PROFESIONAL calcula con su propio id y no confirma pagos', async () => {
        let url = ''
        server.use(
            http.get('*/pagos-profesional/calculo', ({ request }) => {
                url = request.url
                return HttpResponse.json(calculoPagoProfesionalSinTarifaFixture)
            }),
        )

        localStorage.clear()
        iniciarSesionComo('PROFESIONAL', 2)

        const user = userEvent.setup()
        renderPage()

        expect(screen.getByText('Profesional #2')).toBeInTheDocument()
        expect(screen.queryByLabelText('Profesional')).not.toBeInTheDocument()

        await calcular(user)

        expect(await screen.findByRole('status')).toHaveTextContent(
            'SIN_TARIFA',
        )
        expect(new URL(url).searchParams.get('profesionalId')).toBe('2')
        expect(
            screen.queryByRole('button', { name: 'Confirmar pago' }),
        ).not.toBeInTheDocument()
    })

    it('muestra el error del servidor al calcular', async () => {
        server.use(
            http.get('*/pagos-profesional/calculo', () =>
                HttpResponse.json(
                    { mensaje: 'Periodo inválido' },
                    { status: 400 },
                ),
            ),
        )

        const user = userEvent.setup()
        renderPage()

        await waitFor(() =>
            expect(screen.getByLabelText('Profesional')).toHaveValue('1'),
        )
        await calcular(user)

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Periodo inválido',
        )
    })
})
