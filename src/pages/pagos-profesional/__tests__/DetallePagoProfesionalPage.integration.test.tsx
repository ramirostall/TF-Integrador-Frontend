import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pagosProfesionalFixture } from '../../../test/mocks/fixtures'
import { server } from '../../../test/mocks/server'
import { iniciarSesionComo } from '../../../test/sesion'
import { DetallePagoProfesionalPage } from '../DetallePagoProfesionalPage'

function renderPage(id = 1) {
    return render(
        <MemoryRouter initialEntries={[`/pagos-profesional/${id}`]}>
            <Routes>
                <Route
                    path="/pagos-profesional/:id"
                    element={<DetallePagoProfesionalPage />}
                />
                <Route
                    path="/pagos-profesional"
                    element={<p>Listado pagos</p>}
                />
            </Routes>
        </MemoryRouter>,
    )
}

describe('DetallePagoProfesionalPage', () => {
    beforeEach(() => {
        iniciarSesionComo('ADMIN')
    })

    it('carga y muestra el detalle del pago', async () => {
        renderPage()

        expect(await screen.findByText('Pago #1')).toBeInTheDocument()
        expect(
            screen.getByText('Lopez, Ana', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('40000.00', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('36000.00', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('admin@test.com', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('Desconté 2h por enfermedad 12/03', {
                selector: 'dd',
            }),
        ).toBeInTheDocument()
    })

    it('corrige el pago enviando solo los campos permitidos', async () => {
        let cuerpo: Record<string, unknown> | undefined
        server.use(
            http.put('*/pagos-profesional/:id', async ({ params, request }) => {
                cuerpo = (await request.json()) as Record<string, unknown>
                const base = pagosProfesionalFixture.find(
                    (p) => p.id === Number(params.id),
                )!
                return HttpResponse.json({ ...base, ...cuerpo })
            }),
        )

        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Pago #1')

        await user.clear(screen.getByLabelText('Monto confirmado'))
        await user.type(screen.getByLabelText('Monto confirmado'), '37000')
        await user.clear(screen.getByLabelText('Comentario'))
        await user.type(screen.getByLabelText('Comentario'), 'Ajuste final')
        await user.clear(screen.getByLabelText('Fecha de pago'))
        await user.type(screen.getByLabelText('Fecha de pago'), '2026-04-01')
        await user.click(
            screen.getByRole('button', { name: 'Guardar cambios' }),
        )

        expect(
            await screen.findByText('Pago actualizado correctamente.'),
        ).toBeInTheDocument()
        expect(cuerpo).toEqual({
            montoConfirmado: '37000',
            comentario: 'Ajuste final',
            fechaPago: '2026-04-01',
        })
    })

    it('recalcula sin modificar el monto confirmado', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true)

        const user = userEvent.setup()
        renderPage()
        await screen.findByText('Pago #1')

        expect(
            screen.getByText('40000.00', { selector: 'dd' }),
        ).toBeInTheDocument()

        await user.click(
            screen.getByRole('button', { name: 'Recalcular pago' }),
        )

        expect(
            await screen.findByText('Pago recalculado correctamente.'),
        ).toBeInTheDocument()
        expect(
            screen.getByText('44000.00', { selector: 'dd' }),
        ).toBeInTheDocument()
        expect(
            screen.getByText('36000.00', { selector: 'dd' }),
        ).toBeInTheDocument()
    })

    it('un PROFESIONAL no ve edición ni recálculo', async () => {
        localStorage.clear()
        iniciarSesionComo('PROFESIONAL', 1)
        renderPage()

        await screen.findByText('Pago #1')
        expect(screen.queryByText('Corregir pago')).not.toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: 'Recalcular pago' }),
        ).not.toBeInTheDocument()
    })

    it('muestra error cuando el pago no existe', async () => {
        server.use(
            http.get('*/pagos-profesional/:id', () =>
                HttpResponse.json(
                    { mensaje: 'Pago no encontrado' },
                    { status: 404 },
                ),
            ),
        )
        renderPage(99)

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Pago no encontrado',
        )
    })
})
