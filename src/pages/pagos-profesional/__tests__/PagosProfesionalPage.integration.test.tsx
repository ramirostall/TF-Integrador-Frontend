import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { server } from '../../../test/mocks/server'
import { iniciarSesionComo } from '../../../test/sesion'
import { PagosProfesionalPage } from '../PagosProfesionalPage'

function renderPage() {
    return render(
        <MemoryRouter>
            <PagosProfesionalPage />
        </MemoryRouter>,
    )
}

describe('PagosProfesionalPage', () => {
    beforeEach(() => {
        iniciarSesionComo('ADMIN')
    })

    it('carga y muestra el historial de pagos', async () => {
        renderPage()

        expect(screen.getByText('Cargando pagos...')).toBeInTheDocument()
        expect(await screen.findByText('36000.00')).toBeInTheDocument()
        expect(screen.getAllByText('15000.00')).toHaveLength(2)
        expect(
            screen.getAllByText('Lopez, Ana', { selector: 'td' }),
        ).toHaveLength(2)
        expect(screen.getAllByText('PAGADO')).toHaveLength(2)
        expect(
            screen.getAllByText('2026-03-31', { selector: 'td' }),
        ).toHaveLength(2)
    })

    it('filtra los pagos por tipo de espacio', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('36000.00')

        await user.selectOptions(
            screen.getByLabelText('Tipo de espacio'),
            'GIMNASIO',
        )

        await waitFor(() =>
            expect(screen.queryByText('15000.00')).not.toBeInTheDocument(),
        )
        expect(screen.getByText('36000.00')).toBeInTheDocument()
    })

    it('filtra los pagos por periodo', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('36000.00')

        const inputPeriodo = screen.getByLabelText('Periodo')
        await user.type(inputPeriodo, '2026-02')

        expect(
            await screen.findByText('No hay pagos registrados.'),
        ).toBeInTheDocument()
        expect(screen.queryByText('36000.00')).not.toBeInTheDocument()
    })

    it('muestra error cuando falla la carga', async () => {
        server.use(
            http.get('*/pagos-profesional', () =>
                HttpResponse.json({ mensaje: 'Fallo' }, { status: 500 }),
            ),
        )
        renderPage()

        expect(await screen.findByRole('alert')).toHaveTextContent('Fallo')
    })

    it('un PROFESIONAL ve solo sus pagos sin selector de profesional', async () => {
        localStorage.clear()
        iniciarSesionComo('PROFESIONAL', 1)
        renderPage()

        expect(await screen.findByText('36000.00')).toBeInTheDocument()
        expect(
            screen.queryByRole('combobox', { name: 'Profesional' }),
        ).not.toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: 'Calcular pago' }),
        ).toBeInTheDocument()
    })
})
