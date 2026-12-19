import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { server } from '../../test/mocks/server'
import { iniciarSesionComo } from '../../test/sesion'
import { InicioPage } from '../InicioPage'

const TITULOS = [
    'Turnos cancelados por mes',
    'Profesional con más turnos por día',
    'Cantidad de turnos por día',
    'Distribución de turnos por profesional',
]

function renderPage() {
    return render(
        <MemoryRouter>
            <InicioPage />
        </MemoryRouter>,
    )
}

function grafico(titulo: string) {
    return within(screen.getByRole('region', { name: titulo }))
}

describe('InicioPage', () => {
    it('el ADMIN ve los 4 gráficos con los datos del back', async () => {
        iniciarSesionComo('ADMIN')
        renderPage()

        expect(screen.getByText('Rol: ADMIN')).toBeInTheDocument()
        for (const titulo of TITULOS) {
            expect(
                screen.getByRole('region', { name: titulo }),
            ).toBeInTheDocument()
        }

        // Meses y días formateados en español.
        expect(
            await grafico('Turnos cancelados por mes').findByRole('cell', {
                name: 'dic 2026',
            }),
        ).toBeInTheDocument()

        const top = grafico('Profesional con más turnos por día')
        expect(
            await top.findByRole('cell', { name: 'lun 14' }),
        ).toBeInTheDocument()
        expect(top.getAllByRole('cell', { name: 'Lopez, Ana' })).toHaveLength(3)
        expect(top.getAllByRole('cell', { name: 'Sin turnos' })).toHaveLength(2)

        const distribucion = grafico('Distribución de turnos por profesional')
        expect(
            await distribucion.findByRole('cell', { name: 'Garcia, Juan' }),
        ).toBeInTheDocument()
        expect(
            distribucion.getByRole('cell', { name: '60%' }),
        ).toBeInTheDocument()

        const porDia = grafico('Cantidad de turnos por día')
        expect(
            await porDia.findByRole('cell', { name: 'jue 17' }),
        ).toBeInTheDocument()
        expect(porDia.getByRole('button', { name: 'Semana' })).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it.each(['PROFESIONAL', 'PACIENTE'] as const)(
        'el %s ve la Home de siempre, sin gráficos ni pedidos a /estadisticas',
        async (rol) => {
            let pidioEstadisticas = false
            server.events.on('request:start', ({ request }) => {
                if (request.url.includes('/estadisticas/')) {
                    pidioEstadisticas = true
                }
            })
            iniciarSesionComo(rol)
            renderPage()

            expect(screen.getByText(`Rol: ${rol}`)).toBeInTheDocument()
            expect(screen.queryByRole('region')).not.toBeInTheDocument()
            for (const titulo of TITULOS) {
                expect(screen.queryByText(titulo)).not.toBeInTheDocument()
            }
            expect(pidioEstadisticas).toBe(false)
            server.events.removeAllListeners()
        },
    )

    it('el toggle Mes pide periodo=mes y muestra los días del mes', async () => {
        const user = userEvent.setup()
        const periodos: (string | null)[] = []
        server.events.on('request:start', ({ request }) => {
            const url = new URL(request.url)
            if (url.pathname.endsWith('/estadisticas/turnos-por-dia')) {
                periodos.push(url.searchParams.get('periodo'))
            }
        })
        iniciarSesionComo('ADMIN')
        renderPage()

        const porDia = grafico('Cantidad de turnos por día')
        await porDia.findByRole('cell', { name: 'jue 17' })
        expect(
            porDia.getByText('Semana actual (lunes a domingo)'),
        ).toBeVisible()

        await user.click(porDia.getByRole('button', { name: 'Mes' }))

        expect(
            await porDia.findByRole('cell', { name: 'jue 31' }),
        ).toBeInTheDocument()
        expect(porDia.getByText('Mes actual')).toBeInTheDocument()
        expect(porDia.getByRole('button', { name: 'Mes' })).toHaveAttribute(
            'aria-pressed',
            'true',
        )
        expect(periodos).toEqual(['semana', 'mes'])
        server.events.removeAllListeners()
    })

    it('si falla un endpoint muestra el error en ese gráfico y los demás siguen', async () => {
        server.use(
            http.get('*/estadisticas/cancelados-por-mes', () =>
                HttpResponse.json(null, { status: 500 }),
            ),
        )
        iniciarSesionComo('ADMIN')
        renderPage()

        expect(
            await grafico('Turnos cancelados por mes').findByRole('alert'),
        ).toHaveTextContent('No se pudieron cargar los turnos cancelados.')
        expect(
            await grafico('Cantidad de turnos por día').findByRole('cell', {
                name: 'jue 17',
            }),
        ).toBeInTheDocument()
        expect(screen.getAllByRole('alert')).toHaveLength(1)
    })

    it('muestra el estado vacío cuando todo da 0', async () => {
        server.use(
            http.get('*/estadisticas/turnos-por-profesional', () =>
                HttpResponse.json({
                    desde: '2026-12-01',
                    hasta: '2026-12-31',
                    datos: [],
                }),
            ),
        )
        iniciarSesionComo('ADMIN')
        renderPage()

        expect(
            await grafico('Distribución de turnos por profesional').findByText(
                'No hay turnos para mostrar.',
            ),
        ).toBeInTheDocument()
    })
})
