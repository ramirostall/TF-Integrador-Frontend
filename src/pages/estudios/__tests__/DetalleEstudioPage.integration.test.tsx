import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DetalleEstudioPage } from '../DetalleEstudioPage'
import { iniciarSesionComo } from '../../../test/sesion'
import { estudiosFixture } from '../../../test/mocks/fixtures'
import { server } from '../../../test/mocks/server'

function renderPage(id = '1') {
    return render(
        <MemoryRouter initialEntries={[`/estudios/${id}`]}>
            <Routes>
                <Route path="/estudios/:id" element={<DetalleEstudioPage />} />
                <Route path="/estudios" element={<div>Listado estudios</div>} />
            </Routes>
        </MemoryRouter>,
    )
}

const archivoPDF = new File(['contenido de pdf'], 'nuevo.pdf', {
    type: 'application/pdf',
})

describe('DetalleEstudioPage', () => {
    beforeEach(() => {
        localStorage.clear()
        server.use(
            http.put('*/estudios/:id/archivo', ({ params }) => {
                const id = Number(params.id)
                return HttpResponse.json({
                    id,
                    pacienteId: 10,
                    tipo: 'Hemograma completo',
                    fecha: '2026-02-10',
                    descripcion: 'Control de rutina',
                    archivoURL: `https://archivos.test.com/estudios/${id}/archivo.pdf`,
                    createdAt: '2026-02-10T08:00:00Z',
                    updatedAt: '2026-01-01T00:00:00Z',
                })
            }),
        )
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('estudio sin archivo adjunto (id 1)', () => {
        it('carga y muestra los datos del estudio', async () => {
            renderPage('1')

            expect(screen.getByText('Cargando estudio...')).toBeInTheDocument()
            await screen.findByText('Estudio 1')
            expect(
                screen.getByText('Pérez, Ana (DNI 12345678)'),
            ).toBeInTheDocument()
            expect(screen.getByText('Hemograma completo')).toBeInTheDocument()
            expect(screen.getByText('2026-02-10')).toBeInTheDocument()
            expect(screen.getByText('Control de rutina')).toBeInTheDocument()
        })

        it('muestra "Sin archivo adjunto" cuando no hay archivoURL', async () => {
            renderPage('1')
            await screen.findByText('Estudio 1')

            expect(screen.getByText('Sin archivo adjunto.')).toBeInTheDocument()
            expect(
                screen.queryByRole('button', { name: 'Abrir archivo' }),
            ).not.toBeInTheDocument()
        })

        it('reemplaza el archivo y muestra mensaje de éxito', async () => {
            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Estudio 1')

            await user.upload(
                screen.getByLabelText('Reemplazar archivo'),
                archivoPDF,
            )
            await user.click(
                screen.getByRole('button', { name: 'Reemplazar archivo' }),
            )

            expect(
                await screen.findByText('Archivo actualizado correctamente.'),
            ).toBeInTheDocument()
        })

        it('rechaza un archivo con tipo no permitido', async () => {
            renderPage('1')
            await screen.findByText('Estudio 1')

            const input = screen.getByLabelText('Reemplazar archivo')
            const archivoTxt = new File(['texto'], 'notas.txt', {
                type: 'text/plain',
            })
            Object.defineProperty(input, 'files', { value: [archivoTxt] })
            fireEvent.change(input)

            expect(
                screen.getByText(
                    'Tipo de archivo no permitido. Solo se aceptan PDF, JPEG o PNG.',
                ),
            ).toBeInTheDocument()
        })
    })

    describe('estudio con archivo adjunto (id 2)', () => {
        it('muestra el botón "Abrir archivo" y lo abre en una pestaña nueva', async () => {
            const openSpy = vi
                .spyOn(window, 'open')
                .mockImplementation(() => null as unknown as Window)

            renderPage('2')
            await screen.findByText('Estudio 2')
            expect(
                screen.getByText('Gómez, Juan (DNI 87654321)'),
            ).toBeInTheDocument()
            expect(screen.getByText('Radiografía de tórax')).toBeInTheDocument()
            expect(
                screen.getByText('El estudio tiene un archivo adjunto.'),
            ).toBeInTheDocument()

            await userEvent
                .setup()
                .click(screen.getByRole('button', { name: 'Abrir archivo' }))

            expect(openSpy).toHaveBeenCalledWith(
                'https://archivos.test.com/estudios/2/download',
                '_blank',
                'noopener,noreferrer',
            )
        })

        it('muestra el error cuando no se puede obtener la URL del archivo', async () => {
            server.use(
                http.get(
                    '*/estudios/:id/archivo',
                    () =>
                        new HttpResponse(
                            JSON.stringify({ mensaje: 'Sin archivo' }),
                            { status: 500 },
                        ),
                ),
            )

            renderPage('2')
            await screen.findByText('Estudio 2')

            await userEvent
                .setup()
                .click(screen.getByRole('button', { name: 'Abrir archivo' }))

            // obtenerMensajeError extrae 'mensaje' del cuerpo de la respuesta
            const alerta = await screen.findByRole('alert')
            expect(alerta).toHaveTextContent('Sin archivo')
        })
    })

    describe('estudio no encontrado', () => {
        it('muestra el error cuando el estudio no existe', async () => {
            renderPage('999')

            expect(await screen.findByText('No encontrado')).toBeInTheDocument()
        })
    })

    describe('botones de editar y eliminar', () => {
        beforeEach(() => {
            server.use(
                http.put('*/estudios/:id', async ({ params, request }) => {
                    const id = Number(params.id)
                    const body = (await request.json()) as Record<
                        string,
                        unknown
                    >
                    return HttpResponse.json({
                        id,
                        pacienteId: 10,
                        tipo: body.tipo ?? 'Hemograma completo',
                        fecha: body.fecha ?? '2026-02-10',
                        descripcion: body.descripcion ?? 'Control de rutina',
                        archivoURL: null,
                        createdAt: '2026-02-10T08:00:00Z',
                        updatedAt: '2026-02-10T08:00:00Z',
                    })
                }),
                http.delete('*/estudios/:id', () =>
                    HttpResponse.json({
                        id: 1,
                        mensaje: 'Estudio eliminado',
                    }),
                ),
            )
        })

        it('muestra el botón "Editar estudio" para ADMIN', async () => {
            iniciarSesionComo('ADMIN')
            renderPage('1')
            await screen.findByText('Estudio 1')

            expect(
                screen.getByRole('button', { name: 'Editar estudio' }),
            ).toBeInTheDocument()
        })

        it('muestra el botón "Editar estudio" para PACIENTE', async () => {
            iniciarSesionComo('PACIENTE')
            renderPage('1')
            await screen.findByText('Estudio 1')

            expect(
                screen.getByRole('button', { name: 'Editar estudio' }),
            ).toBeInTheDocument()
        })

        it('no muestra el botón "Editar estudio" para PROFESIONAL', async () => {
            iniciarSesionComo('PROFESIONAL')
            renderPage('1')
            await screen.findByText('Estudio 1')

            expect(
                screen.queryByRole('button', { name: 'Editar estudio' }),
            ).not.toBeInTheDocument()
        })

        it('muestra el botón "Eliminar estudio" para ADMIN', async () => {
            iniciarSesionComo('ADMIN')
            renderPage('1')
            await screen.findByText('Estudio 1')

            expect(
                screen.getByRole('button', { name: 'Eliminar estudio' }),
            ).toBeInTheDocument()
        })

        it('muestra el botón "Eliminar estudio" para PACIENTE', async () => {
            iniciarSesionComo('PACIENTE')
            renderPage('1')
            await screen.findByText('Estudio 1')

            expect(
                screen.getByRole('button', { name: 'Eliminar estudio' }),
            ).toBeInTheDocument()
        })

        it('no muestra el botón "Eliminar estudio" para PROFESIONAL', async () => {
            iniciarSesionComo('PROFESIONAL')
            renderPage('1')
            await screen.findByText('Estudio 1')

            expect(
                screen.queryByRole('button', { name: 'Eliminar estudio' }),
            ).not.toBeInTheDocument()
        })

        it('edita el estudio y envía PUT con los datos', async () => {
            iniciarSesionComo('ADMIN')
            let cuerpoEnviado: Record<string, unknown> | null = null
            server.use(
                http.put('*/estudios/:id', async ({ request }) => {
                    cuerpoEnviado = (await request.json()) as Record<
                        string,
                        unknown
                    >
                    return HttpResponse.json({
                        id: 1,
                        pacienteId: 10,
                        ...cuerpoEnviado,
                        archivoURL: null,
                    })
                }),
            )

            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Estudio 1')

            await user.click(
                screen.getByRole('button', { name: 'Editar estudio' }),
            )

            await user.clear(screen.getByLabelText('Tipo'))
            await user.type(
                screen.getByLabelText('Tipo'),
                'Tomografía computada',
            )
            await user.clear(screen.getByLabelText('Descripción'))
            await user.type(
                screen.getByLabelText('Descripción'),
                'Control de seguimiento',
            )

            await user.click(
                screen.getByRole('button', { name: 'Guardar cambios' }),
            )

            expect(cuerpoEnviado).toEqual({
                tipo: 'Tomografía computada',
                descripcion: 'Control de seguimiento',
            })
        })

        it('elimina el estudio tras confirmar', async () => {
            iniciarSesionComo('ADMIN')
            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
            let eliminado = false
            server.use(
                http.delete('*/estudios/:id', () => {
                    eliminado = true
                    return HttpResponse.json({
                        id: 1,
                        mensaje: 'Estudio eliminado',
                    })
                }),
            )

            const user = userEvent.setup()
            renderPage('1')
            await screen.findByText('Estudio 1')

            await user.click(
                screen.getByRole('button', { name: 'Eliminar estudio' }),
            )

            expect(confirmSpy).toHaveBeenCalled()
            expect(eliminado).toBe(true)
            expect(
                await screen.findByText('Listado estudios'),
            ).toBeInTheDocument()
        })
    })
    describe('consistencia de los datos al editar', () => {
        /** API con estado; el PUT responde sin includes, como el backend. */
        function simularApi() {
            const estado = { ...estudiosFixture[1] }
            server.use(
                http.get('*/estudios/:id', () => HttpResponse.json(estado)),
                http.put('*/estudios/:id', async ({ request }) => {
                    Object.assign(estado, await request.json())
                    return HttpResponse.json({
                        ...estado,
                        paciente: undefined,
                        autorizaciones: undefined,
                    })
                }),
            )
        }

        async function editarTipo(
            user: ReturnType<typeof userEvent.setup>,
            tipo: string,
        ) {
            await user.click(
                screen.getByRole('button', { name: 'Editar estudio' }),
            )
            await user.clear(screen.getByLabelText('Tipo'))
            await user.type(screen.getByLabelText('Tipo'), tipo)
            await user.click(
                screen.getByRole('button', { name: 'Guardar cambios' }),
            )
        }

        beforeEach(() => {
            iniciarSesionComo('PACIENTE')
        })

        it('conserva el paciente y las autorizaciones después de guardar', async () => {
            simularApi()
            const user = userEvent.setup()
            renderPage('2')
            await screen.findByText('Estudio 2')

            await editarTipo(user, 'Tomografía')

            expect(await screen.findByText('Tomografía')).toBeInTheDocument()
            expect(screen.getByText('Lopez, Ana')).toBeInTheDocument()
            expect(screen.getByText(/\(DNI /)).toBeInTheDocument()
        })

        it('no pisa la edición guardada mientras se subía un archivo', async () => {
            simularApi()
            let terminarSubida = () => {}
            const subida = new Promise<void>((resolve) => {
                terminarSubida = resolve
            })
            server.use(
                http.put('*/estudios/:id/archivo', async () => {
                    await subida
                    return HttpResponse.json({ archivoURL: 'nuevo.pdf' })
                }),
            )
            const user = userEvent.setup()
            renderPage('2')
            await screen.findByText('Estudio 2')

            await user.upload(
                screen.getByLabelText('Reemplazar archivo'),
                archivoPDF,
            )
            await user.click(
                screen.getByRole('button', { name: 'Reemplazar archivo' }),
            )
            await editarTipo(user, 'Tomografía')
            await screen.findByText('Tomografía')

            terminarSubida()

            await screen.findByText('Archivo actualizado correctamente.')
            expect(screen.getByText('Tomografía')).toBeInTheDocument()
        })

        it('muestra una sola vez el error al guardar', async () => {
            simularApi()
            server.use(
                http.put('*/estudios/:id', () =>
                    HttpResponse.json(
                        { mensaje: 'Datos inválidos' },
                        { status: 400 },
                    ),
                ),
            )
            const user = userEvent.setup()
            renderPage('2')
            await screen.findByText('Estudio 2')

            await editarTipo(user, 'Tomografía')

            expect(await screen.findAllByRole('alert')).toHaveLength(1)
            expect(screen.getByLabelText('Tipo')).toHaveValue('Tomografía')
        })
    })
})
