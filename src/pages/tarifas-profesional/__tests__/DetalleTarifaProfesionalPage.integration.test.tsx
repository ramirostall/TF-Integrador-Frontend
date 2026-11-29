import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../../../test/mocks/server'
import { tarifasProfesionalFixture } from '../../../test/mocks/fixtures'
import { iniciarSesionComo } from '../../../test/sesion'
import { DetalleTarifaProfesionalPage } from '../DetalleTarifaProfesionalPage'

function renderPage(id = 1) {
    return render(
        <MemoryRouter initialEntries={[`/tarifas-profesional/${id}`]}>
            <Routes>
                <Route
                    path="/tarifas-profesional/:id"
                    element={<DetalleTarifaProfesionalPage />}
                />
                <Route
                    path="/tarifas-profesional"
                    element={<p>Listado tarifas</p>}
                />
            </Routes>
        </MemoryRouter>,
    )
}

describe('DetalleTarifaProfesionalPage', () => {
    beforeEach(() => {
        iniciarSesionComo('ADMIN')
    })

    it('carga y muestra el detalle de la tarifa', async () => {
        renderPage()

        expect(await screen.findByText('Tarifa #1')).toBeInTheDocument()
        expect(
            screen.getByText('Kinesiologia', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('Gimnasio', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('2000.00', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('Vigente', { selector: 'dd' }),
        ).toBeInTheDocument()
    })

    it('da de baja la tarifa con un PUT parcial sin DELETE', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true)

        let cuerpo: Record<string, unknown> | undefined
        server.use(
            http.put(
                '*/tarifas-profesional/:id',
                async ({ params, request }) => {
                    cuerpo = (await request.json()) as Record<string, unknown>
                    const base = tarifasProfesionalFixture.find(
                        (t) => t.id === Number(params.id),
                    )!
                    return HttpResponse.json({
                        ...base,
                        fechaHasta: cuerpo.fechaHasta,
                    })
                },
            ),
        )

        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Tarifa #1')

        await user.click(screen.getByRole('button', { name: 'Dar de baja' }))

        expect(
            await screen.findByText('Tarifa dada de baja correctamente.'),
        ).toBeInTheDocument()
        expect(Object.keys(cuerpo ?? {})).toEqual(['fechaHasta'])
        expect(
            screen.getByText('Dada de baja', { selector: 'dd' }),
        ).toBeInTheDocument()
    })

    it('un PROFESIONAL no ve edición ni baja', async () => {
        localStorage.clear()
        iniciarSesionComo('PROFESIONAL', 2)
        renderPage()

        await screen.findByText('Tarifa #1')
        expect(screen.queryByText('Editar tarifa')).not.toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: 'Dar de baja' }),
        ).not.toBeInTheDocument()
    })

    it('muestra error cuando la tarifa no existe', async () => {
        server.use(
            http.get('*/tarifas-profesional/:id', () =>
                HttpResponse.json(
                    { mensaje: 'Tarifa de profesional no encontrada' },
                    { status: 404 },
                ),
            ),
        )
        renderPage(99)

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Tarifa de profesional no encontrada',
        )
    })
})
