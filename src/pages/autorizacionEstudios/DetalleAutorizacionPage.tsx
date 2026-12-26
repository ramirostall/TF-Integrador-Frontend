import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { obtenerUsuarioGuardado } from '../../services/authService'
import {
    actualizarAutorizacion,
    eliminarAutorizacion,
    obtenerAutorizacionPorId,
    verificarVigencia,
    revocarAutorizacion,
} from '../../services/autorizacionEstudioService'
import { listarProfesionales } from '../../services/profesionalService'
import type { ProfesionalOpcion } from '../../services/profesionalService'
import type {
    ActualizarAutorizacionEstudio,
    AutorizacionEstudio,
    EstadoAutorizacion,
} from '../../types/estudio'
import { obtenerMensajeError } from '../../utils/errores'

export function DetalleAutorizacionPage() {
    const { id } = useParams()
    const autorizacionId = id ? Number(id) : NaN

    const errorInicial = Number.isNaN(autorizacionId)
        ? 'ID de autorización inválido.'
        : ''

    const [error, setError] = useState(errorInicial)
    const [cargando, setCargando] = useState(Number.isNaN(autorizacionId))
    const [autorizacion, setAutorizacion] =
        useState<AutorizacionEstudio | null>(null)
    const [vigencia, setVigencia] = useState<{
        estaVigente: boolean
        estaVencida: boolean
    } | null>(null)
    const [revocando, setRevocando] = useState(false)
    const [editando, setEditando] = useState(false)
    const [fechaAutorizacionEdit, setFechaAutorizacionEdit] = useState('')
    const [fechaVencimientoEdit, setFechaVencimientoEdit] = useState('')
    const [estadoEdit, setEstadoEdit] =
        useState<EstadoAutorizacion>('DISPONIBLE')
    const [profesionalIdEdit, setProfesionalIdEdit] = useState('')
    const [profesionales, setProfesionales] = useState<ProfesionalOpcion[]>([])
    const [guardandoEdicion, setGuardandoEdicion] = useState(false)
    const [eliminando, setEliminando] = useState(false)
    const [mensaje, setMensaje] = useState('')

    const navigate = useNavigate()

    const usuario = obtenerUsuarioGuardado()
    const rol = usuario?.rol
    const puedeEditar = rol === 'ADMIN' || rol === 'PACIENTE'
    const puedeRevocar =
        rol === 'ADMIN' || rol === 'PROFESIONAL' || rol === 'PACIENTE'

    useEffect(() => {
        if (Number.isNaN(autorizacionId)) return

        async function cargar() {
            try {
                const [a, v] = await Promise.all([
                    obtenerAutorizacionPorId(autorizacionId),
                    verificarVigencia(autorizacionId),
                ])
                setAutorizacion(a)
                setVigencia(v)
            } catch (err) {
                setError(
                    obtenerMensajeError(
                        err,
                        'No se pudo cargar la autorización.',
                    ),
                )
            } finally {
                setCargando(false)
            }
        }

        cargar()
    }, [autorizacionId])

    async function abrirEdicion() {
        if (!autorizacion) return

        // Se parte siempre de los datos actuales: si se revocó recién, el
        // formulario no debe conservar el estado anterior.
        setFechaAutorizacionEdit(autorizacion.fechaAutorizacion)
        setFechaVencimientoEdit(autorizacion.fechaVencimiento)
        setEstadoEdit(autorizacion.estado)
        setProfesionalIdEdit(String(autorizacion.profesionalId))
        setError('')
        setMensaje('')
        setEditando(true)

        try {
            setProfesionales(await listarProfesionales())
        } catch (err) {
            setError(
                obtenerMensajeError(
                    err,
                    'No se pudieron cargar los profesionales.',
                ),
            )
        }
    }

    function cancelarEdicion() {
        setEditando(false)
        setError('')
        setMensaje('')
    }

    /** El PUT no devuelve el estudio, el profesional ni la vigencia. */
    async function recargar(id: number) {
        try {
            const [a, v] = await Promise.all([
                obtenerAutorizacionPorId(id),
                verificarVigencia(id),
            ])
            setAutorizacion(a)
            setVigencia(v)
        } catch {
            setError(
                'Los cambios se guardaron, pero no se pudieron mostrar. Recargá la página.',
            )
        }
    }

    async function handleGuardarEdicion(
        event: React.FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault()

        if (!autorizacion) return

        setError('')
        setMensaje('')

        const datos: ActualizarAutorizacionEstudio = {}
        if (fechaAutorizacionEdit !== autorizacion.fechaAutorizacion) {
            datos.fechaAutorizacion = fechaAutorizacionEdit
        }
        if (fechaVencimientoEdit !== autorizacion.fechaVencimiento) {
            datos.fechaVencimiento = fechaVencimientoEdit
        }
        if (estadoEdit !== autorizacion.estado) {
            datos.estado = estadoEdit
        }
        if (Number(profesionalIdEdit) !== autorizacion.profesionalId) {
            datos.profesionalId = Number(profesionalIdEdit)
        }

        if (Object.keys(datos).length === 0) {
            setMensaje('No hay cambios para guardar.')
            return
        }

        setGuardandoEdicion(true)

        try {
            await actualizarAutorizacion(autorizacion.id, datos)
            setEditando(false)
            setMensaje('Autorización actualizada correctamente.')
            await recargar(autorizacion.id)
        } catch (err) {
            setError(
                obtenerMensajeError(
                    err,
                    'No se pudo actualizar la autorización.',
                ),
            )
        } finally {
            setGuardandoEdicion(false)
        }
    }

    async function handleEliminarAutorizacion() {
        if (
            !window.confirm(
                '¿Estás seguro de eliminar esta autorización? Esta acción no se puede deshacer.',
            )
        )
            return

        if (!autorizacion) return

        setEliminando(true)
        setError('')
        setMensaje('')

        try {
            await eliminarAutorizacion(autorizacion.id)
            navigate('/autorizaciones')
        } catch (err) {
            setError(
                obtenerMensajeError(
                    err,
                    'No se pudo eliminar la autorización.',
                ),
            )
        } finally {
            setEliminando(false)
        }
    }

    const manejarRevocar = async () => {
        if (!window.confirm('¿Estás seguro de revocar esta autorización?'))
            return
        setRevocando(true)
        setError('')
        setMensaje('')
        try {
            await revocarAutorizacion(autorizacionId)
            setAutorizacion((prev) =>
                prev ? { ...prev, estado: 'VENCIDO' } : null,
            )
            setVigencia({ estaVigente: false, estaVencida: true })
        } catch (err) {
            setError(
                obtenerMensajeError(err, 'No se pudo revocar la autorización.'),
            )
        } finally {
            setRevocando(false)
        }
    }

    if (cargando) return <p>Cargando autorización...</p>
    if (!autorizacion) {
        return (
            <main>
                {error && (
                    <p role="alert" className="mensaje-error">
                        {error}
                    </p>
                )}
                <p>
                    <Link to="/autorizaciones">Volver al listado</Link>
                </p>
            </main>
        )
    }

    // El profesional actual siempre figura, aunque la lista no haya cargado.
    const profesionalActual = autorizacion.profesional ?? {
        id: autorizacion.profesionalId,
        nombre: '',
        apellido: `#${autorizacion.profesionalId}`,
        especialidad: '',
    }
    const opcionesProfesional = profesionales.some(
        (profesional) => profesional.id === profesionalActual.id,
    )
        ? profesionales
        : [profesionalActual, ...profesionales]

    return (
        <main>
            <h1>Autorización #{autorizacion.id}</h1>

            {puedeEditar && (
                <p>
                    <button
                        type="button"
                        onClick={abrirEdicion}
                        disabled={editando || revocando}
                    >
                        {editando ? 'Editando...' : 'Editar autorización'}
                    </button>{' '}
                    <button
                        type="button"
                        onClick={handleEliminarAutorizacion}
                        disabled={eliminando}
                    >
                        {eliminando ? 'Eliminando...' : 'Eliminar autorización'}
                    </button>
                </p>
            )}

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {mensaje && <p className="mensaje-exito">{mensaje}</p>}

            {editando ? (
                <form onSubmit={handleGuardarEdicion}>
                    <label>
                        Fecha de autorización
                        <input
                            id="fechaAutorizacion"
                            type="date"
                            required
                            disabled={guardandoEdicion}
                            value={fechaAutorizacionEdit}
                            onChange={(e) =>
                                setFechaAutorizacionEdit(e.target.value)
                            }
                        />
                    </label>
                    <label>
                        Fecha de vencimiento
                        <input
                            id="fechaVencimiento"
                            type="date"
                            required
                            disabled={guardandoEdicion}
                            min={fechaAutorizacionEdit || undefined}
                            value={fechaVencimientoEdit}
                            onChange={(e) =>
                                setFechaVencimientoEdit(e.target.value)
                            }
                        />
                    </label>
                    <label>
                        Estado
                        <select
                            id="estado"
                            required
                            disabled={guardandoEdicion}
                            value={estadoEdit}
                            onChange={(e) =>
                                setEstadoEdit(
                                    e.target.value as EstadoAutorizacion,
                                )
                            }
                        >
                            <option value="DISPONIBLE">DISPONIBLE</option>
                            <option value="VENCIDO">VENCIDO</option>
                        </select>
                    </label>
                    <label>
                        Profesional
                        <select
                            id="profesionalId"
                            required
                            disabled={guardandoEdicion}
                            value={profesionalIdEdit}
                            onChange={(e) =>
                                setProfesionalIdEdit(e.target.value)
                            }
                        >
                            {opcionesProfesional.map((profesional) => (
                                <option
                                    key={profesional.id}
                                    value={profesional.id}
                                >
                                    {profesional.apellido}, {profesional.nombre}{' '}
                                    - {profesional.especialidad}
                                </option>
                            ))}
                        </select>
                    </label>

                    <button type="submit" disabled={guardandoEdicion}>
                        {guardandoEdicion ? 'Guardando...' : 'Guardar cambios'}
                    </button>
                    <button
                        type="button"
                        onClick={cancelarEdicion}
                        disabled={guardandoEdicion}
                    >
                        Cancelar
                    </button>
                </form>
            ) : (
                <table
                    style={{
                        width: '100%',
                        maxWidth: '500px',
                        borderCollapse: 'collapse',
                        marginTop: '12px',
                    }}
                >
                    <tbody>
                        <tr>
                            <td
                                style={{ fontWeight: 'bold', padding: '6px 0' }}
                            >
                                ID
                            </td>
                            <td style={{ padding: '6px 0' }}>
                                {autorizacion.id}
                            </td>
                        </tr>
                        <tr>
                            <td
                                style={{ fontWeight: 'bold', padding: '6px 0' }}
                            >
                                Estudio
                            </td>
                            <td style={{ padding: '6px 0' }}>
                                {autorizacion.estudio?.tipo ??
                                    `#${autorizacion.estudioId}`}
                            </td>
                        </tr>
                        <tr>
                            <td
                                style={{ fontWeight: 'bold', padding: '6px 0' }}
                            >
                                Profesional
                            </td>
                            <td style={{ padding: '6px 0' }}>
                                {autorizacion.profesional
                                    ? `${autorizacion.profesional.nombre} ${autorizacion.profesional.apellido}` +
                                      (autorizacion.profesional.especialidad
                                          ? ` - ${autorizacion.profesional.especialidad}`
                                          : '')
                                    : `#${autorizacion.profesionalId}`}
                            </td>
                        </tr>
                        <tr>
                            <td
                                style={{ fontWeight: 'bold', padding: '6px 0' }}
                            >
                                Fecha de autorización
                            </td>
                            <td style={{ padding: '6px 0' }}>
                                {autorizacion.fechaAutorizacion}
                            </td>
                        </tr>
                        <tr>
                            <td
                                style={{ fontWeight: 'bold', padding: '6px 0' }}
                            >
                                Fecha de vencimiento
                            </td>
                            <td style={{ padding: '6px 0' }}>
                                {autorizacion.fechaVencimiento}
                            </td>
                        </tr>
                        <tr>
                            <td
                                style={{ fontWeight: 'bold', padding: '6px 0' }}
                            >
                                Estado
                            </td>
                            <td style={{ padding: '6px 0' }}>
                                <span
                                    style={{
                                        textTransform: 'uppercase',
                                        fontWeight: 'bold',
                                        color:
                                            autorizacion.estado === 'DISPONIBLE'
                                                ? 'green'
                                                : 'red',
                                    }}
                                >
                                    {autorizacion.estado}
                                </span>
                            </td>
                        </tr>
                        {vigencia && (
                            <tr>
                                <td
                                    style={{
                                        fontWeight: 'bold',
                                        padding: '6px 0',
                                    }}
                                >
                                    Vigencia
                                </td>
                                <td style={{ padding: '6px 0' }}>
                                    {vigencia.estaVigente
                                        ? 'Vigente'
                                        : 'Vencida'}
                                    {!vigencia.estaVigente &&
                                        vigencia.estaVencida &&
                                        ' (fecha vencida)'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            )}

            <div
                style={{
                    marginTop: '20px',
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                }}
            >
                <Link
                    to="/autorizaciones"
                    style={{
                        textDecoration: 'none',
                        padding: '8px 12px',
                        border: '1px solid #999',
                        borderRadius: '4px',
                    }}
                >
                    Volver al listado
                </Link>
                {puedeRevocar &&
                    !editando &&
                    autorizacion.estado === 'DISPONIBLE' && (
                        <button
                            type="button"
                            onClick={manejarRevocar}
                            disabled={revocando}
                            style={{
                                background: '#c00',
                                color: '#fff',
                                border: 'none',
                                padding: '8px 12px',
                                borderRadius: '4px',
                                cursor: revocando ? 'default' : 'pointer',
                            }}
                        >
                            {revocando
                                ? 'Revocando...'
                                : 'Revocar autorización'}
                        </button>
                    )}
            </div>
        </main>
    )
}
