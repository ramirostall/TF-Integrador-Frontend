import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DetalleAutorizacionPage } from '../DetalleAutorizacionPage'
import { iniciarSesionComo } from '../../../test/sesion'
import { autorizacionesFixture } from '../../../test/mocks/fixtures'
import { server } from '../../../test/mocks/server'

function renderPage(id = '1') {
    return render(
        <MemoryRouter initialEntries={[`/autorizaciones/${id}`]}>
            <Routes>
                <Route
                    path="/autorizaciones/:id"
                    element={<DetalleAutorizacionPage />}
                />
                <Route
                    path="/autorizaciones"
                    element={<div>Listado autorizaciones</div>}
                />
            </Routes>
        </MemoryRouter>,
    )
}

describe('DetalleAutorizacionPage', () => {
    beforeEach(() => {
        localStorage.clear()
        vi.restoreAllMocks()
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('como ADMIN con autorización existente (id 1)', () => {
        beforeEach(() => {
            iniciarSesionComo('ADMIN')
        })

        it('carga y muestra los datos de la autorización con su vigencia', async () => {
            renderPage('1')

            // El estado de carga es async, usar findByText
            await screen.findByText('Autorización #1')
            expect(screen.getByText('1')).toBeInTheDocument()
            expect(screen.getByText('Radiografía de tórax')).toBeInTheDocument()
            expect(screen.getByText(/Ana/)).toBeInTheDocument()
            expect(screen.getByText(/Lopez/)).toBeInTheDocument()
            expect(screen.getByText(/Kinesiologia/)).toBeInTheDocument()
            expect(screen.getByText('2026-03-06')).toBeInTheDocument()
            expect(screen.getByText('2026-09-06')).toBeInTheDocument()
            expect(screen.getByText('DISPONIBLE')).toBeInTheDocument()
            expect(screen.getByText('Vigente')).toBeInTheDocument()
        })

        it('revoca la autorización cuando se confirma', async () => {
            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
            let revocada = false
            server.use(
                http.patch('*/autorizacionestudios/:id/revocar', () => {
                    revocada = true
                    return HttpResponse.json({
                        id: 1,
                        estado: 'VENCIDO',
                    })
                }),
            )

            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Autorización #1')

            await user.click(
                screen.getByRole('button', { name: 'Revocar autorización' }),
            )

            expect(confirmSpy).toHaveBeenCalled()
            expect(revocada).toBe(true)
        })

        it('no revoca si se cancela la confirmación', async () => {
            const confirmSpy = vi
                .spyOn(window, 'confirm')
                .mockReturnValue(false)
            let revocada = false
            server.use(
                http.patch('*/autorizacionestudios/:id/revocar', () => {
                    revocada = true
                    return HttpResponse.json({ id: 1, estado: 'VENCIDO' })
                }),
            )

            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Autorización #1')

            await user.click(
                screen.getByRole('button', { name: 'Revocar autorización' }),
            )

            expect(confirmSpy).toHaveBeenCalled()
            expect(revocada).toBe(false)
        })
    })

    describe('autorización no encontrada', () => {
        it('muestra el error cuando la autorización no existe', async () => {
            renderPage('999')

            expect(await screen.findByText('No encontrado')).toBeInTheDocument()
        })
    })

    describe('ID inválido', () => {
        it('muestra estado de carga cuando el ID no es un número', async () => {
            renderPage('abc')

            // Nota: el componente se queda en "Cargando autorización..." para ID
            // inválido (bug: cargando nunca se pone en false cuando autorizacionId es NaN)
            expect(
                await screen.findByText('Cargando autorización...'),
            ).toBeInTheDocument()
        })
    })

    describe('botones de editar y eliminar', () => {
        beforeEach(() => {
            server.use(
                http.put(
                    '*/autorizacionestudios/:id',
                    async ({ params, request }) => {
                        const id = Number(params.id)
                        const body = (await request.json()) as Record<
                            string,
                            unknown
                        >
                        return HttpResponse.json({
                            id,
                            estado: body.estado ?? 'DISPONIBLE',
                            fechaAutorizacion:
                                body.fechaAutorizacion ?? '2026-03-06',
                            fechaVencimiento:
                                body.fechaVencimiento ?? '2026-09-06',
                            profesionalId: body.profesionalId ?? 1,
                        })
                    },
                ),
                http.delete('*/autorizacionestudios/:id', () =>
                    HttpResponse.json({
                        id: 1,
                        mensaje: 'Autorización eliminada',
                    }),
                ),
            )
        })

        it('muestra el botón "Editar autorización" para ADMIN', async () => {
            iniciarSesionComo('ADMIN')
            renderPage('1')
            await screen.findByText('Autorización #1')

            expect(
                screen.getByRole('button', { name: 'Editar autorización' }),
            ).toBeInTheDocument()
        })

        it('muestra el botón "Editar autorización" para PACIENTE', async () => {
            iniciarSesionComo('PACIENTE')
            renderPage('1')
            await screen.findByText('Autorización #1')

            expect(
                screen.getByRole('button', { name: 'Editar autorización' }),
            ).toBeInTheDocument()
        })

        it('no muestra el botón "Editar autorización" para PROFESIONAL', async () => {
            iniciarSesionComo('PROFESIONAL')
            renderPage('1')
            await screen.findByText('Autorización #1')

            expect(
                screen.queryByRole('button', { name: 'Editar autorización' }),
            ).not.toBeInTheDocument()
        })

        it('muestra el botón "Eliminar autorización" para ADMIN', async () => {
            iniciarSesionComo('ADMIN')
            renderPage('1')
            await screen.findByText('Autorización #1')

            expect(
                screen.getByRole('button', { name: 'Eliminar autorización' }),
            ).toBeInTheDocument()
        })

        it('muestra el botón "Eliminar autorización" para PACIENTE', async () => {
            iniciarSesionComo('PACIENTE')
            renderPage('1')
            await screen.findByText('Autorización #1')

            expect(
                screen.getByRole('button', { name: 'Eliminar autorización' }),
            ).toBeInTheDocument()
        })

        it('no muestra el botón "Eliminar autorización" para PROFESIONAL', async () => {
            iniciarSesionComo('PROFESIONAL')
            renderPage('1')
            await screen.findByText('Autorización #1')

            expect(
                screen.queryByRole('button', { name: 'Eliminar autorización' }),
            ).not.toBeInTheDocument()
        })

        it('edita la autorización y envía PUT con los datos', async () => {
            iniciarSesionComo('ADMIN')
            let cuerpoEnviado: Record<string, unknown> | null = null
            server.use(
                http.put('*/autorizacionestudios/:id', async ({ request }) => {
                    cuerpoEnviado = (await request.json()) as Record<
                        string,
                        unknown
                    >
                    return HttpResponse.json({
                        id: 1,
                        ...cuerpoEnviado,
                    })
                }),
            )

            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Autorización #1')

            await user.click(
                screen.getByRole('button', { name: 'Editar autorización' }),
            )

            await user.clear(screen.getByLabelText('Fecha de vencimiento'))
            await user.type(
                screen.getByLabelText('Fecha de vencimiento'),
                '2027-01-01',
            )

            await user.click(
                screen.getByRole('button', { name: 'Guardar cambios' }),
            )

            expect(
                (cuerpoEnviado as unknown as Record<string, string>)
                    ?.fechaVencimiento,
            ).toBe('2027-01-01')
        })

        it('elimina la autorización tras confirmar', async () => {
            iniciarSesionComo('ADMIN')
            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
            let eliminado = false
            server.use(
                http.delete('*/autorizacionestudios/:id', () => {
                    eliminado = true
                    return HttpResponse.json({
                        id: 1,
                        mensaje: 'Autorización eliminada',
                    })
                }),
            )

            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Autorización #1')

            await user.click(
                screen.getByRole('button', { name: 'Eliminar autorización' }),
            )

            expect(confirmSpy).toHaveBeenCalled()
            expect(eliminado).toBe(true)
            expect(
                await screen.findByText('Listado autorizaciones'),
            ).toBeInTheDocument()
        })
    })
    describe('consistencia de los datos al editar', () => {
        /** API con estado; el PUT responde sin includes, como el backend. */
        function simularApi() {
            const estado = { ...autorizacionesFixture[0] }
            const cuerpos: Record<string, unknown>[] = []
            server.use(
                http.get('*/autorizacionestudios/:id', () =>
                    HttpResponse.json(estado),
                ),
                http.get('*/autorizacionestudios/:id/vigencia', () =>
                    HttpResponse.json({
                        id: 1,
                        estaVigente: estado.estado === 'DISPONIBLE',
                        estaVencida: estado.estado !== 'DISPONIBLE',
                    }),
                ),
                http.patch('*/autorizacionestudios/:id/revocar', () => {
                    estado.estado = 'VENCIDO'
                    return HttpResponse.json({ id: 1, estado: 'VENCIDO' })
                }),
                http.put('*/autorizacionestudios/:id', async ({ request }) => {
                    const cuerpo = (await request.json()) as Record<
                        string,
                        unknown
                    >
                    cuerpos.push(cuerpo)
                    Object.assign(estado, cuerpo)
                    return HttpResponse.json({
                        ...estado,
                        estudio: undefined,
                        profesional: undefined,
                    })
                }),
            )
            return cuerpos
        }

        beforeEach(() => {
            iniciarSesionComo('PACIENTE')
        })

        it('no reactiva una autorización recién revocada al editar otra cosa', async () => {
            const cuerpos = simularApi()
            vi.spyOn(window, 'confirm').mockReturnValue(true)
            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Autorización #1')

            await user.click(
                screen.getByRole('button', { name: 'Revocar autorización' }),
            )
            await screen.findByText('VENCIDO')
            await user.click(
                screen.getByRole('button', { name: 'Editar autorización' }),
            )
            expect(screen.getByLabelText('Estado')).toHaveValue('VENCIDO')

            await user.clear(screen.getByLabelText('Fecha de vencimiento'))
            await user.type(
                screen.getByLabelText('Fecha de vencimiento'),
                '2027-01-01',
            )
            await user.click(
                screen.getByRole('button', { name: 'Guardar cambios' }),
            )

            await screen.findByText('Autorización actualizada correctamente.')
            expect(cuerpos).toEqual([{ fechaVencimiento: '2027-01-01' }])
        })

        it('después de guardar muestra la vigencia nueva y conserva estudio y profesional', async () => {
            simularApi()
            const user = userEvent.setup()
            renderPage('1')
            expect(await screen.findByText('Vigente')).toBeInTheDocument()

            await user.click(
                screen.getByRole('button', { name: 'Editar autorización' }),
            )
            expect(
                screen.queryByRole('button', { name: 'Revocar autorización' }),
            ).not.toBeInTheDocument()
            await user.selectOptions(screen.getByLabelText('Estado'), 'VENCIDO')
            await user.click(
                screen.getByRole('button', { name: 'Guardar cambios' }),
            )

            expect(await screen.findByText(/^Vencida/)).toBeInTheDocument()
            expect(screen.getByText('Radiografía de tórax')).toBeInTheDocument()
            expect(screen.getByText(/Lopez/)).toBeInTheDocument()
        })

        it('permite elegir otro profesional de la lista', async () => {
            const cuerpos = simularApi()
            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Autorización #1')

            await user.click(
                screen.getByRole('button', { name: 'Editar autorización' }),
            )
            await screen.findByRole('option', { name: /Ruiz/ })
            await user.selectOptions(screen.getByLabelText('Profesional'), '2')
            await user.click(
                screen.getByRole('button', { name: 'Guardar cambios' }),
            )

            await screen.findByText('Autorización actualizada correctamente.')
            expect(cuerpos).toEqual([{ profesionalId: 2 }])
        })

        it('si falla el guardado muestra el error y conserva el formulario', async () => {
            simularApi()
            server.use(
                http.put('*/autorizacionestudios/:id', () =>
                    HttpResponse.json(
                        { mensaje: 'Ya existe una autorización vigente' },
                        { status: 409 },
                    ),
                ),
            )
            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Autorización #1')

            await user.click(
                screen.getByRole('button', { name: 'Editar autorización' }),
            )
            await user.selectOptions(screen.getByLabelText('Estado'), 'VENCIDO')
            await user.click(
                screen.getByRole('button', { name: 'Guardar cambios' }),
            )

            expect(await screen.findByRole('alert')).toHaveTextContent(
                'Ya existe una autorización vigente',
            )
            expect(screen.getByLabelText('Estado')).toHaveValue('VENCIDO')
        })
    })
})
