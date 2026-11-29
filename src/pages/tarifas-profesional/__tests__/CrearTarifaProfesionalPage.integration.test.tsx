import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { server } from '../../../test/mocks/server'
import { iniciarSesionComo } from '../../../test/sesion'
import { CrearTarifaProfesionalPage } from '../CrearTarifaProfesionalPage'

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/tarifas-profesional/nuevo']}>
            <Routes>
                <Route
                    path="/tarifas-profesional/nuevo"
                    element={<CrearTarifaProfesionalPage />}
                />
                <Route
                    path="/tarifas-profesional/:id"
                    element={<p>Detalle tarifa creada</p>}
                />
            </Routes>
        </MemoryRouter>,
    )
}

async function completarDatosComunes(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Precio por hora'), '2000')
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-01-01')
}

describe('CrearTarifaProfesionalPage', () => {
    beforeEach(() => {
        iniciarSesionComo('ADMIN')
    })

    it('crea una tarifa por ESPECIALIDAD sin profesionalId', async () => {
        let cuerpo: Record<string, unknown> | undefined
        server.use(
            http.post('*/tarifas-profesional', async ({ request }) => {
                cuerpo = (await request.json()) as Record<string, unknown>
                return HttpResponse.json({ id: 4 }, { status: 201 })
            }),
        )

        const user = userEvent.setup()
        renderPage()

        await user.type(screen.getByLabelText('Especialidad'), 'Cardiologia')
        await user.selectOptions(
            screen.getByLabelText('Tipo de espacio'),
            'GIMNASIO',
        )
        await completarDatosComunes(user)
        await user.click(screen.getByRole('button', { name: 'Crear tarifa' }))

        expect(
            await screen.findByText('Detalle tarifa creada'),
        ).toBeInTheDocument()
        expect(cuerpo).toMatchObject({
            alcance: 'ESPECIALIDAD',
            especialidad: 'Cardiologia',
            tipoEspacio: 'GIMNASIO',
            precioPorHora: '2000',
            fechaDesde: '2026-01-01',
        })
        expect(cuerpo).not.toHaveProperty('profesionalId')
    })

    it('crea una tarifa por PROFESIONAL sin especialidad', async () => {
        let cuerpo: Record<string, unknown> | undefined
        server.use(
            http.post('*/tarifas-profesional', async ({ request }) => {
                cuerpo = (await request.json()) as Record<string, unknown>
                return HttpResponse.json({ id: 5 }, { status: 201 })
            }),
        )

        const user = userEvent.setup()
        renderPage()

        await user.selectOptions(
            screen.getByLabelText('Alcance'),
            'PROFESIONAL',
        )
        await user.selectOptions(screen.getByLabelText('Profesional'), '2')
        await completarDatosComunes(user)
        await user.click(screen.getByRole('button', { name: 'Crear tarifa' }))

        expect(
            await screen.findByText('Detalle tarifa creada'),
        ).toBeInTheDocument()
        expect(cuerpo).toMatchObject({
            alcance: 'PROFESIONAL',
            profesionalId: 2,
            tipoEspacio: 'CONSULTORIO',
            precioPorHora: '2000',
            fechaDesde: '2026-01-01',
        })
        expect(cuerpo).not.toHaveProperty('especialidad')
    })

    it('muestra el error del servidor cuando falla la creación', async () => {
        server.use(
            http.post('*/tarifas-profesional', () =>
                HttpResponse.json(
                    {
                        mensaje:
                            'La tarifa se superpone con otra vigente para la misma clave y rango de fechas',
                    },
                    { status: 409 },
                ),
            ),
        )

        const user = userEvent.setup()
        renderPage()

        await user.type(screen.getByLabelText('Especialidad'), 'Cardiologia')
        await completarDatosComunes(user)
        await user.click(screen.getByRole('button', { name: 'Crear tarifa' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'La tarifa se superpone con otra vigente para la misma clave y rango de fechas',
        )
    })
})
