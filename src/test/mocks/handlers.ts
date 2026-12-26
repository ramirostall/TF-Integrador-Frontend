import { http, HttpResponse } from 'msw'
import type { TipoEspacio } from '../../types/espacio'
import {
    agendasFixture,
    autorizacionesFixture,
    asignacionesEspacioFixture,
    calculoPagoProfesionalFixture,
    canceladosPorMesFixture,
    espaciosFixture,
    estudiosFixture,
    horariosLibresFixture,
    pacientesFixture,
    pagosProfesionalFixture,
    profesionalTopPorDiaFixture,
    profesionalesFixture,
    tarifasProfesionalFixture,
    turnosFixture,
    turnosPorDiaMesFixture,
    turnosPorDiaSemanaFixture,
    turnosPorProfesionalFixture,
    usuariosFixture,
} from './fixtures'

export const TOKEN_VERIFICACION_VALIDO = 'token-verificacion-valido'

/** Lee `?busqueda=` como lo hace el backend: recortado y sin mayúsculas. */
function terminoBusqueda(request: Request): string {
    const valor = new URL(request.url).searchParams.get('busqueda') ?? ''
    return valor.trim().toLowerCase()
}

function contiene(
    termino: string,
    ...campos: (string | null | undefined)[]
): boolean {
    return campos.some((campo) => campo?.toLowerCase().includes(termino))
}

export const handlers = [
    http.post('*/auth/verificar-email', async ({ request }) => {
        const { token } = (await request.json()) as { token?: string }
        return token === TOKEN_VERIFICACION_VALIDO
            ? HttpResponse.json({
                  mensaje:
                      'Email verificado correctamente. Ya podés iniciar sesión.',
              })
            : HttpResponse.json(
                  {
                      mensaje: 'El enlace de verificación es inválido o expiró',
                  },
                  { status: 400 },
              )
    }),
    http.get('*/usuarios/email/:email', ({ params }) => {
        const email = decodeURIComponent(String(params.email))
        const usuario = usuariosFixture.find((u) => u.email === email)
        return usuario
            ? HttpResponse.json(usuario)
            : HttpResponse.json({ mensaje: 'No encontrado' }, { status: 404 })
    }),
    http.get('*/usuarios', ({ request }) => {
        const termino = terminoBusqueda(request)
        if (!termino) {
            return HttpResponse.json(usuariosFixture)
        }
        // Mismo criterio que el backend: email y rol con ILIKE,
        // "activo"/"inactivo" por estado y el id exacto si es numérico.
        return HttpResponse.json(
            usuariosFixture.filter(
                (u) =>
                    contiene(termino, u.email, u.rol) ||
                    (termino === 'activo' && u.activo) ||
                    (termino === 'inactivo' && !u.activo) ||
                    String(u.id) === termino,
            ),
        )
    }),
    http.get('*/usuarios/:id', ({ params }) => {
        const id = Number(params.id)
        const usuario = usuariosFixture.find((u) => u.id === id)
        return usuario
            ? HttpResponse.json(usuario)
            : HttpResponse.json({ mensaje: 'No encontrado' }, { status: 404 })
    }),
    http.post('*/usuarios', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            { id: 99, activo: true, ...body },
            { status: 201 },
        )
    }),
    http.put('*/usuarios/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base = usuariosFixture.find((u) => u.id === id) || {
            id,
            rol: 'PROFESIONAL',
            activo: true,
            email: '',
        }
        return HttpResponse.json({ ...base, ...body, id })
    }),
    http.patch('*/usuarios/:id/desactivar', ({ params }) => {
        const id = Number(params.id)
        const base = usuariosFixture.find((u) => u.id === id) || {
            id,
            rol: 'PROFESIONAL',
            email: '',
            activo: true,
        }
        return HttpResponse.json({ ...base, activo: false })
    }),
    http.patch('*/usuarios/:id/reactivar', ({ params }) => {
        const id = Number(params.id)
        const base = usuariosFixture.find((u) => u.id === id) || {
            id,
            rol: 'PROFESIONAL',
            email: '',
            activo: false,
        }
        return HttpResponse.json({ ...base, activo: true })
    }),

    http.get('*/pacientes', ({ request }) => {
        const termino = terminoBusqueda(request)
        if (!termino) {
            return HttpResponse.json(pacientesFixture)
        }
        // Mismo criterio que el backend: ILIKE sobre nombre, apellido, dni,
        // teléfono y email de la cuenta, más el id exacto si es numérico.
        return HttpResponse.json(
            pacientesFixture.filter(
                (p) =>
                    contiene(
                        termino,
                        p.nombre,
                        p.apellido,
                        p.dni,
                        p.telefono,
                        p.usuario?.email,
                    ) || String(p.id) === termino,
            ),
        )
    }),
    http.get('*/pacientes/me', () => HttpResponse.json(pacientesFixture[0])),
    http.get('*/pacientes/:id', ({ params }) => {
        const id = Number(params.id)
        const paciente = pacientesFixture.find((p) => p.id === id)
        return paciente
            ? HttpResponse.json(paciente)
            : HttpResponse.json({ mensaje: 'No encontrado' }, { status: 404 })
    }),
    http.post('*/pacientes/admin', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 51, ...body }, { status: 201 })
    }),
    http.post('*/pacientes', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 50, ...body }, { status: 201 })
    }),
    http.put('*/pacientes/me', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ ...pacientesFixture[0], ...body })
    }),
    http.put('*/pacientes/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            pacientesFixture.find((p) => p.id === id) || pacientesFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),
    http.patch('*/pacientes/:id/desactivar', ({ params }) => {
        const id = Number(params.id)
        const base =
            pacientesFixture.find((p) => p.id === id) || pacientesFixture[0]!
        return HttpResponse.json({
            ...base,
            id,
            usuario: { ...base.usuario!, activo: false },
        })
    }),
    http.patch('*/pacientes/:id/reactivar', ({ params }) => {
        const id = Number(params.id)
        const base =
            pacientesFixture.find((p) => p.id === id) || pacientesFixture[0]!
        return HttpResponse.json({
            ...base,
            id,
            usuario: { ...base.usuario!, activo: true },
        })
    }),
    http.delete(
        '*/pacientes/:id',
        () => new HttpResponse(null, { status: 204 }),
    ),

    http.get('*/estudios', ({ request }) => {
        const termino = terminoBusqueda(request)
        // Mismo criterio que el backend: ILIKE sobre tipo, descripción, fecha
        // y nombre/apellido del paciente, más id o pacienteId si es numérico.
        return HttpResponse.json(
            estudiosFixture.filter(
                (e) =>
                    !termino ||
                    contiene(
                        termino,
                        e.tipo,
                        e.descripcion,
                        e.fecha,
                        e.paciente?.nombre,
                        e.paciente?.apellido,
                    ) ||
                    String(e.id) === termino ||
                    String(e.pacienteId) === termino,
            ),
        )
    }),
    http.get('*/estudios/paciente/:pacienteId', ({ params, request }) => {
        const pacienteId = Number(params.pacienteId)
        const termino = terminoBusqueda(request)
        return HttpResponse.json(
            estudiosFixture.filter(
                (e) =>
                    e.pacienteId === pacienteId &&
                    (!termino ||
                        contiene(termino, e.tipo, e.descripcion, e.fecha) ||
                        String(e.id) === termino),
            ),
        )
    }),
    http.get('*/estudios/:id', ({ params }) => {
        const id = Number(params.id)
        const estudio = estudiosFixture.find((e) => e.id === id)
        return estudio
            ? HttpResponse.json(estudio)
            : HttpResponse.json({ mensaje: 'No encontrado' }, { status: 404 })
    }),
    http.post('*/estudios', async ({ request }) => {
        const formData = await request.formData()
        return HttpResponse.json(
            {
                id: 99,
                pacienteId: Number(formData.get('pacienteId')),
                tipo: String(formData.get('tipo')),
                fecha: String(formData.get('fecha')),
                descripcion: String(formData.get('descripcion')),
                archivoURL: formData.get('archivo')
                    ? 'https://archivos.test.com/estudios/99.pdf'
                    : null,
                createdAt: '2026-01-01T00:00:00Z',
                updatedAt: '2026-01-01T00:00:00Z',
            },
            { status: 201 },
        )
    }),
    http.put('*/estudios/:id/archivo', async ({ params, request }) => {
        const id = Number(params.id)
        const formData = await request.formData()
        const archivo = formData.get('archivo')
        return HttpResponse.json({
            id,
            pacienteId: 10,
            tipo: 'Hemograma completo',
            fecha: '2026-02-10',
            descripcion: 'Control de rutina',
            archivoURL: archivo
                ? `https://archivos.test.com/estudios/${id}/archivo.pdf`
                : null,
            createdAt: '2026-02-10T08:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
        })
    }),
    http.get('*/estudios/:id/archivo', ({ params }) => {
        const id = Number(params.id)
        return HttpResponse.json({
            url: `https://archivos.test.com/estudios/${id}/download`,
            expiresIn: 3600,
        })
    }),

    http.put('*/estudios/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            estudiosFixture.find((e) => e.id === id) ?? estudiosFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),

    http.delete('*/estudios/:id', ({ params }) => {
        const id = Number(params.id)
        const base =
            estudiosFixture.find((e) => e.id === id) ?? estudiosFixture[0]
        return HttpResponse.json({ ...base, mensaje: 'Estudio eliminado' })
    }),

    http.get('*/autorizacionestudios', ({ request }) => {
        const termino = terminoBusqueda(request)
        // Mismo criterio que el backend: estado, fechas, tipo del estudio y
        // nombre/apellido del profesional, más id o estudioId si es numérico.
        return HttpResponse.json(
            autorizacionesFixture.filter(
                (a) =>
                    !termino ||
                    contiene(
                        termino,
                        a.estado,
                        a.fechaAutorizacion,
                        a.fechaVencimiento,
                        a.estudio?.tipo,
                        a.profesional?.nombre,
                        a.profesional?.apellido,
                    ) ||
                    String(a.id) === termino ||
                    String(a.estudioId) === termino,
            ),
        )
    }),
    http.get('*/autorizacionestudios/:id', ({ params }) => {
        const id = Number(params.id)
        const autorizacion = autorizacionesFixture.find((a) => a.id === id)
        return autorizacion
            ? HttpResponse.json(autorizacion)
            : HttpResponse.json({ mensaje: 'No encontrado' }, { status: 404 })
    }),
    http.post('*/autorizacionestudios', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            { id: 99, estado: 'DISPONIBLE', ...body },
            { status: 201 },
        )
    }),
    http.patch('*/autorizacionestudios/:id/revocar', ({ params }) => {
        const id = Number(params.id)
        const base = autorizacionesFixture.find((a) => a.id === id) || {
            id,
            estado: 'DISPONIBLE',
        }
        return HttpResponse.json({ ...base, estado: 'VENCIDO' })
    }),
    http.get('*/autorizacionestudios/:id/vigencia', ({ params }) => {
        const id = Number(params.id)
        return HttpResponse.json({
            id,
            estaVigente: true,
            estaVencida: false,
        })
    }),

    http.put('*/autorizacionestudios/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base = autorizacionesFixture.find((a) => a.id === id) || {
            id,
            estado: 'DISPONIBLE',
        }
        return HttpResponse.json({ ...base, ...body, id })
    }),

    http.delete('*/autorizacionestudios/:id', ({ params }) => {
        const id = Number(params.id)
        const base = autorizacionesFixture.find((a) => a.id === id) || {
            id,
            estado: 'DISPONIBLE',
        }
        return HttpResponse.json({ ...base, mensaje: 'Autorización eliminada' })
    }),

    http.get('*/agendas', ({ request }) => {
        const url = new URL(request.url)
        const profesionalId = url.searchParams.get('profesionalId')
        const activo = url.searchParams.get('activo')
        const diaSemana = url.searchParams.get('diaSemana')
        const termino = terminoBusqueda(request)

        const diasValidos = [
            'LUNES',
            'MARTES',
            'MIERCOLES',
            'JUEVES',
            'VIERNES',
            'SABADO',
            'DOMINGO',
        ]

        if (diaSemana && !diasValidos.includes(diaSemana)) {
            return HttpResponse.json(
                { mensaje: 'diaSemana inválido' },
                { status: 400 },
            )
        }

        let resultado = [...agendasFixture]

        if (profesionalId) {
            resultado = resultado.filter(
                (agenda) => agenda.profesionalId === Number(profesionalId),
            )
        }
        if (activo !== null) {
            resultado = resultado.filter(
                (agenda) => agenda.activo === (activo === 'true'),
            )
        }
        if (diaSemana) {
            resultado = resultado.filter(
                (agenda) => agenda.diaSemana === diaSemana,
            )
        }
        if (termino) {
            resultado = resultado.filter(
                (agenda) =>
                    contiene(
                        termino,
                        agenda.profesional.nombre,
                        agenda.profesional.apellido,
                        agenda.profesional.especialidad,
                        agenda.profesional.matricula,
                    ) ||
                    String(agenda.id) === termino ||
                    String(agenda.profesionalId) === termino,
            )
        }

        return HttpResponse.json(resultado)
    }),
    http.get('*/agendas/profesional/:profesionalId', ({ params }) => {
        const profesionalId = Number(params.profesionalId)
        return HttpResponse.json(
            agendasFixture.filter((a) => a.profesionalId === profesionalId),
        )
    }),
    http.get('*/agendas/:id', ({ params }) => {
        const id = Number(params.id)
        const agenda = agendasFixture.find((a) => a.id === id)
        return agenda
            ? HttpResponse.json(agenda)
            : HttpResponse.json(
                  { mensaje: 'Agenda no encontrada' },
                  { status: 404 },
              )
    }),
    http.post('*/agendas', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            {
                id: 3,
                activo: true,
                createdAt: '2026-01-03T00:00:00Z',
                updatedAt: '2026-01-03T00:00:00Z',
                profesional: agendasFixture[0].profesional,
                ...body,
            },
            { status: 201 },
        )
    }),
    http.put('*/agendas/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            agendasFixture.find((a) => a.id === id) ?? agendasFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),
    http.patch(
        '*/agendas/:id/desactivar',
        () => new HttpResponse(null, { status: 204 }),
    ),
    http.patch('*/agendas/:id/activar', ({ params }) => {
        const id = Number(params.id)
        const base =
            agendasFixture.find((a) => a.id === id) ?? agendasFixture[0]
        return HttpResponse.json({ ...base, activo: true })
    }),

    http.get('*/espacios/ocupacion', () => HttpResponse.json({ data: [] })),
    http.get('*/espacios', ({ request }) => {
        const url = new URL(request.url)
        const activo = url.searchParams.get('activo')
        const tipo = url.searchParams.get('tipo')
        const ubicacion = url.searchParams.get('ubicacion')
        const termino = terminoBusqueda(request)

        let resultado = [...espaciosFixture]

        if (activo !== null) {
            resultado = resultado.filter(
                (espacio) => espacio.activo === (activo === 'true'),
            )
        }
        if (tipo) {
            resultado = resultado.filter((espacio) => espacio.tipo === tipo)
        }
        if (ubicacion) {
            resultado = resultado.filter(
                (espacio) => espacio.ubicacion === ubicacion,
            )
        }
        if (termino) {
            resultado = resultado.filter(
                (espacio) =>
                    contiene(termino, espacio.nombre) ||
                    String(espacio.id) === termino,
            )
        }

        return HttpResponse.json(resultado)
    }),
    http.get('*/espacios/:id', ({ params }) => {
        const id = Number(params.id)
        const espacio = espaciosFixture.find((e) => e.id === id)
        return espacio
            ? HttpResponse.json(espacio)
            : HttpResponse.json(
                  { mensaje: 'Espacio no encontrado' },
                  { status: 404 },
              )
    }),
    http.post('*/espacios', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            {
                id: 99,
                activo: true,
                createdAt: '2026-01-03T00:00:00Z',
                updatedAt: '2026-01-03T00:00:00Z',
                ...body,
            },
            { status: 201 },
        )
    }),
    http.put('*/espacios/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            espaciosFixture.find((e) => e.id === id) ?? espaciosFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),
    http.patch('*/espacios/:id/desactivar', ({ params }) => {
        const id = Number(params.id)
        const base =
            espaciosFixture.find((e) => e.id === id) ?? espaciosFixture[0]
        return HttpResponse.json({ ...base, id, activo: false })
    }),
    http.patch('*/espacios/:id/reactivar', ({ params }) => {
        const id = Number(params.id)
        const base =
            espaciosFixture.find((e) => e.id === id) ?? espaciosFixture[0]
        return HttpResponse.json({ ...base, id, activo: true })
    }),
    http.delete(
        '*/espacios/:id',
        () => new HttpResponse(null, { status: 204 }),
    ),

    http.get('*/asignaciones-espacio', ({ request }) => {
        const url = new URL(request.url)
        const espacioId = url.searchParams.get('espacioId')
        const profesionalId = url.searchParams.get('profesionalId')
        const tipo = url.searchParams.get('tipo')
        const termino = terminoBusqueda(request)

        let resultado = [...asignacionesEspacioFixture]

        if (espacioId) {
            resultado = resultado.filter(
                (a) => a.espacioId === Number(espacioId),
            )
        }
        if (profesionalId) {
            resultado = resultado.filter(
                (a) => a.profesionalId === Number(profesionalId),
            )
        }
        if (tipo) {
            resultado = resultado.filter((a) => a.tipo === tipo)
        }
        if (termino) {
            const esNumero = /^\d+$/.test(termino)
            resultado = resultado.filter((a) => {
                const nombreProfesional =
                    `${a.profesional.apellido} ${a.profesional.nombre}`.toLowerCase()
                const nombreEspacio = a.espacio.nombre.toLowerCase()
                return (
                    nombreProfesional.includes(termino) ||
                    nombreEspacio.includes(termino) ||
                    (esNumero &&
                        (String(a.id) === termino ||
                            String(a.espacioId) === termino ||
                            String(a.profesionalId) === termino))
                )
            })
        }

        return HttpResponse.json(resultado)
    }),

    http.get('*/asignaciones-espacio/:id', ({ params }) => {
        const id = Number(params.id)
        const asignacion = asignacionesEspacioFixture.find((a) => a.id === id)
        return asignacion
            ? HttpResponse.json(asignacion)
            : HttpResponse.json(
                  { mensaje: 'Asignación no encontrada' },
                  { status: 404 },
              )
    }),
    http.post('*/asignaciones-espacio', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            {
                id: 99,
                createdAt: '2026-01-03T00:00:00Z',
                updatedAt: '2026-01-03T00:00:00Z',
                profesional: { id: 1, nombre: 'Ana', apellido: 'Lopez' },
                espacio: {
                    id: 1,
                    nombre: 'Gimnasio Adelante',
                    tipo: 'GIMNASIO',
                    ubicacion: 'ADELANTE',
                },
                diaSemana: null,
                fecha: null,
                ...body,
            },
            { status: 201 },
        )
    }),
    http.put('*/asignaciones-espacio/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            asignacionesEspacioFixture.find((a) => a.id === id) ??
            asignacionesEspacioFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),
    http.delete(
        '*/asignaciones-espacio/:id',
        () => new HttpResponse(null, { status: 204 }),
    ),

    http.get('*/tarifas-profesional', ({ request }) => {
        const url = new URL(request.url)
        const alcance = url.searchParams.get('alcance')
        const especialidad = url.searchParams.get('especialidad')
        const profesionalId = url.searchParams.get('profesionalId')
        const tipoEspacio = url.searchParams.get('tipoEspacio')
        const vigente = url.searchParams.get('vigente')
        const termino = terminoBusqueda(request)

        let resultado = [...tarifasProfesionalFixture]

        if (alcance) {
            resultado = resultado.filter((t) => t.alcance === alcance)
        }
        if (especialidad) {
            resultado = resultado.filter((t) => t.especialidad === especialidad)
        }
        if (profesionalId) {
            resultado = resultado.filter(
                (t) => t.profesionalId === Number(profesionalId),
            )
        }
        if (tipoEspacio) {
            resultado = resultado.filter((t) => t.tipoEspacio === tipoEspacio)
        }
        if (vigente !== null) {
            resultado = resultado.filter((t) =>
                vigente === 'true'
                    ? t.fechaHasta === null
                    : t.fechaHasta !== null,
            )
        }
        if (termino) {
            resultado = resultado.filter(
                (t) =>
                    contiene(
                        termino,
                        t.especialidad,
                        t.profesional?.nombre,
                        t.profesional?.apellido,
                        t.profesional?.especialidad,
                    ) ||
                    String(t.id) === termino ||
                    String(t.profesionalId) === termino,
            )
        }

        return HttpResponse.json(resultado)
    }),
    http.get('*/tarifas-profesional/:id', ({ params }) => {
        const id = Number(params.id)
        const tarifa = tarifasProfesionalFixture.find((t) => t.id === id)
        return tarifa
            ? HttpResponse.json(tarifa)
            : HttpResponse.json(
                  { mensaje: 'Tarifa de profesional no encontrada' },
                  { status: 404 },
              )
    }),
    http.post('*/tarifas-profesional', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            {
                id: 99,
                createdAt: '2026-01-03T00:00:00Z',
                updatedAt: '2026-01-03T00:00:00Z',
                profesional: null,
                especialidad: null,
                profesionalId: null,
                fechaHasta: null,
                ...body,
            },
            { status: 201 },
        )
    }),
    http.put('*/tarifas-profesional/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            tarifasProfesionalFixture.find((t) => t.id === id) ??
            tarifasProfesionalFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),

    http.get('*/pagos-profesional/calculo', ({ request }) => {
        const url = new URL(request.url)
        const profesionalId = Number(url.searchParams.get('profesionalId'))
        const periodo = url.searchParams.get('periodo') ?? '2026-03'
        const tipoEspacio = url.searchParams.get('tipoEspacio')

        const items = calculoPagoProfesionalFixture.items

        const sinAsignaciones = (tipo: string) => ({
            tipoEspacio: tipo as TipoEspacio,
            horasCalculadas: '0.00',
            montoCalculado: '0.00',
            tarifaAplicada: null,
            tarifasAplicadas: [],
            detalle: [],
            observaciones: [],
        })

        const buscar = (tipo: string) =>
            items.find((item) => item.tipoEspacio === tipo) ??
            sinAsignaciones(tipo)

        return HttpResponse.json({
            profesionalId: profesionalId || 1,
            periodo,
            items: tipoEspacio
                ? [buscar(tipoEspacio)]
                : ['GIMNASIO', 'CONSULTORIO'].map(buscar),
        })
    }),
    http.get('*/pagos-profesional', ({ request }) => {
        const url = new URL(request.url)
        const profesionalId = url.searchParams.get('profesionalId')
        const periodo = url.searchParams.get('periodo')
        const tipoEspacio = url.searchParams.get('tipoEspacio')

        let resultado = [...pagosProfesionalFixture]

        if (profesionalId) {
            resultado = resultado.filter(
                (p) => p.profesionalId === Number(profesionalId),
            )
        }
        if (periodo) {
            resultado = resultado.filter((p) => p.periodo === periodo)
        }
        if (tipoEspacio) {
            resultado = resultado.filter((p) => p.tipoEspacio === tipoEspacio)
        }

        return HttpResponse.json(resultado)
    }),
    http.get('*/pagos-profesional/:id', ({ params }) => {
        const id = Number(params.id)
        const pago = pagosProfesionalFixture.find((p) => p.id === id)
        return pago
            ? HttpResponse.json(pago)
            : HttpResponse.json(
                  { mensaje: 'Pago no encontrado' },
                  { status: 404 },
              )
    }),
    http.post('*/pagos-profesional', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            {
                id: 99,
                estado: 'PAGADO',
                confirmadoPorUsuarioId: 1,
                createdAt: '2026-03-31T00:00:00Z',
                updatedAt: '2026-03-31T00:00:00Z',
                profesional: {
                    id: 1,
                    nombre: 'Ana',
                    apellido: 'Lopez',
                    especialidad: 'Kinesiologia',
                    matricula: 'MP-1234',
                },
                confirmadoPor: { id: 1, email: 'admin@test.com' },
                comentario: null,
                ...body,
            },
            { status: 201 },
        )
    }),
    http.put('*/pagos-profesional/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            pagosProfesionalFixture.find((p) => p.id === id) ??
            pagosProfesionalFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),
    http.post('*/pagos-profesional/:id/recalcular', ({ params }) => {
        const id = Number(params.id)
        const base =
            pagosProfesionalFixture.find((p) => p.id === id) ??
            pagosProfesionalFixture[0]
        return HttpResponse.json({
            ...base,
            horasCalculadas: '22.00',
            montoCalculado: '44000.00',
        })
    }),

    http.get('*/profesionales', ({ request }) => {
        const termino = terminoBusqueda(request)
        if (!termino) {
            return HttpResponse.json(profesionalesFixture)
        }
        // Mismo criterio que el backend: ILIKE sobre nombre, apellido, nombre
        // completo y especialidad; para ADMIN también dni, teléfono y
        // matrícula (el fixture es la vista de ADMIN). Id exacto si es numérico.
        return HttpResponse.json(
            profesionalesFixture.filter(
                (p) =>
                    contiene(
                        termino,
                        p.nombre,
                        p.apellido,
                        `${p.nombre} ${p.apellido}`,
                        p.especialidad,
                        p.dni,
                        p.telefono,
                        p.matricula,
                    ) || String(p.id) === termino,
            ),
        )
    }),
    http.get('*/profesionales/:id', ({ params }) => {
        const id = Number(params.id)
        const profesional = profesionalesFixture.find((p) => p.id === id)
        return profesional
            ? HttpResponse.json(profesional)
            : HttpResponse.json(
                  { mensaje: 'Profesional no encontrado' },
                  { status: 404 },
              )
    }),
    http.post('*/profesionales', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 3, ...body }, { status: 201 })
    }),
    http.put('*/profesionales/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base =
            profesionalesFixture.find((p) => p.id === id) ??
            profesionalesFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),

    http.get('*/turnos/horarios-libres', () =>
        HttpResponse.json(horariosLibresFixture),
    ),
    http.get('*/turnos', ({ request }) => {
        const params = new URL(request.url).searchParams
        const estado = params.get('estado')
        const profesionalId = params.get('profesionalId')
        const pacienteId = params.get('pacienteId')
        const fecha = params.get('fecha')
        const termino = terminoBusqueda(request)
        // Mismo criterio que el backend: los filtros exactos se combinan con
        // la búsqueda ILIKE sobre motivo, estado, fecha, paciente y
        // profesional (más el id exacto si es numérico).
        return HttpResponse.json(
            turnosFixture.filter(
                (t) =>
                    (!estado || t.estado === estado) &&
                    (!profesionalId ||
                        t.profesionalId === Number(profesionalId)) &&
                    (!pacienteId || t.pacienteId === Number(pacienteId)) &&
                    (!fecha || t.fecha === fecha) &&
                    (!termino ||
                        contiene(
                            termino,
                            t.motivo,
                            t.estado,
                            t.fecha,
                            t.paciente?.nombre,
                            t.paciente?.apellido,
                            t.profesional?.nombre,
                            t.profesional?.apellido,
                            t.profesional?.especialidad,
                        ) ||
                        String(t.id) === termino),
            ),
        )
    }),
    http.get('*/turnos/:id', ({ params }) => {
        const id = Number(params.id)
        const turno = turnosFixture.find((t) => t.id === id)
        return turno
            ? HttpResponse.json(turno)
            : HttpResponse.json(
                  { mensaje: 'Turno no encontrado' },
                  { status: 404 },
              )
    }),
    http.post('*/turnos', async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
            { id: 3, estado: 'PENDIENTE', pacienteId: 10, ...body },
            { status: 201 },
        )
    }),
    http.put('*/turnos/:id', async ({ params, request }) => {
        const id = Number(params.id)
        const body = (await request.json()) as Record<string, unknown>
        const base = turnosFixture.find((t) => t.id === id) ?? turnosFixture[0]
        return HttpResponse.json({ ...base, ...body, id })
    }),
    http.delete('*/turnos/:id', ({ params }) => {
        const id = Number(params.id)
        const base = turnosFixture.find((t) => t.id === id) ?? turnosFixture[0]
        return HttpResponse.json({ ...base, estado: 'CANCELADO' })
    }),

    http.get('*/estadisticas/cancelados-por-mes', () =>
        HttpResponse.json(canceladosPorMesFixture),
    ),
    http.get('*/estadisticas/turnos-por-dia', ({ request }) => {
        const periodo =
            new URL(request.url).searchParams.get('periodo') ?? 'semana'
        if (periodo === 'semana') {
            return HttpResponse.json(turnosPorDiaSemanaFixture)
        }
        if (periodo === 'mes') return HttpResponse.json(turnosPorDiaMesFixture)
        return HttpResponse.json(
            { mensaje: 'Periodo inválido' },
            { status: 400 },
        )
    }),
    http.get('*/estadisticas/profesional-top-por-dia', () =>
        HttpResponse.json(profesionalTopPorDiaFixture),
    ),
    http.get('*/estadisticas/turnos-por-profesional', () =>
        HttpResponse.json(turnosPorProfesionalFixture),
    ),
]
