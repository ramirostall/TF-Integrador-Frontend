import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { server } from '../../../test/mocks/server'
import { iniciarSesionComo } from '../../../test/sesion'
import { TarifasProfesionalPage } from '../TarifasProfesionalPage'

function renderPage() {
    return render(
        <MemoryRouter>
            <TarifasProfesionalPage />
        </MemoryRouter>,
    )
}

describe('TarifasProfesionalPage', () => {
    beforeEach(() => {
        iniciarSesionComo('ADMIN')
    })

    it('carga y muestra el listado de tarifas', async () => {
        renderPage()

        expect(screen.getByText('Cargando tarifas...')).toBeInTheDocument()
        expect(await screen.findByText('2000.00')).toBeInTheDocument()
        expect(screen.getByText('1500.00')).toBeInTheDocument()
        expect(screen.getByText('1200.00')).toBeInTheDocument()
        expect(
            screen.getByText('Lopez, Ana', { selector: 'td' }),
        ).toBeInTheDocument()
        expect(screen.getAllByText('Kinesiologia')).toHaveLength(2)
        expect(screen.getAllByText('Vigente')).toHaveLength(2)
        expect(screen.getByText('Dada de baja')).toBeInTheDocument()
    })

    it('filtra por tipo de espacio', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('2000.00')

        await user.selectOptions(
            screen.getByLabelText('Tipo de espacio'),
            'GIMNASIO',
        )

        await waitFor(() =>
            expect(screen.queryByText('1500.00')).not.toBeInTheDocument(),
        )
        expect(screen.getByText('2000.00')).toBeInTheDocument()
    })

    it('filtra por vigencia', async () => {
        const user = userEvent.setup()
        renderPage()
        await screen.findByText('2000.00')

        await user.selectOptions(screen.getByLabelText('Vigencia'), 'false')

        await waitFor(() =>
            expect(screen.queryByText('2000.00')).not.toBeInTheDocument(),
        )
        expect(screen.getByText('1200.00')).toBeInTheDocument()
    })

    it('muestra error cuando falla la carga', async () => {
        server.use(
            http.get('*/tarifas-profesional', () =>
                HttpResponse.json({ mensaje: 'Fallo' }, { status: 500 }),
            ),
        )
        renderPage()

        expect(await screen.findByRole('alert')).toHaveTextContent('Fallo')
    })

    it('muestra estado vacío cuando no hay tarifas', async () => {
        server.use(
            http.get('*/tarifas-profesional', () => HttpResponse.json([])),
        )
        renderPage()

        expect(
            await screen.findByText('No hay tarifas registradas.'),
        ).toBeInTheDocument()
    })

    it('un PROFESIONAL no ve acciones de gestión', async () => {
        localStorage.clear()
        iniciarSesionComo('PROFESIONAL', 2)
        renderPage()

        await screen.findByText('2000.00')
        expect(
            screen.queryByRole('link', { name: 'Nueva tarifa' }),
        ).not.toBeInTheDocument()
        expect(screen.queryByLabelText('Alcance')).not.toBeInTheDocument()
        expect(screen.getByLabelText('Tipo de espacio')).toBeInTheDocument()
    })
})
