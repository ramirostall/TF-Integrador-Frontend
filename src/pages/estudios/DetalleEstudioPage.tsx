import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
    actualizarEstudio,
    eliminarEstudio,
    obtenerEstudioPorId,
    obtenerUrlArchivo,
} from '../../services/estudioService'
import type { Estudio } from '../../types/estudio'
import {
    ACEPTAR_ARCHIVO_ESTUDIO,
    validarArchivoEstudio,
} from '../../utils/archivos'
import { obtenerMensajeError } from '../../utils/errores'

export function DetalleEstudioPage() {
    const { id } = useParams()
    const estudioId = Number(id)

    const [estudio, setEstudio] = useState<Estudio | null>(null)
    const [archivo, setArchivo] = useState<File | null>(null)
    const [error, setError] = useState('')
    const [mensaje, setMensaje] = useState('')
    const [cargando, setCargando] = useState(true)
    const [guardando, setGuardando] = useState(false)
    const [abriendo, setAbriendo] = useState(false)
    const [editando, setEditando] = useState(false)
    const [tipoEdit, setTipoEdit] = useState('')
    const [fechaEdit, setFechaEdit] = useState('')
    const [descripcionEdit, setDescripcionEdit] = useState('')
    const [guardandoEdicion, setGuardandoEdicion] = useState(false)
    const [eliminando, setEliminando] = useState(false)

    const usuario = window.localStorage.getItem('usuario')
    const rol = usuario ? (JSON.parse(usuario) as { rol: string }).rol : null
    const puedeEditar = rol === 'ADMIN' || rol === 'PACIENTE'

    useEffect(() => {
        async function cargarEstudio() {
            try {
                const datos = await obtenerEstudioPorId(estudioId)
                setEstudio(datos)
                setTipoEdit(datos.tipo)
                setFechaEdit(datos.fecha)
                setDescripcionEdit(datos.descripcion)
            } catch (error) {
                setError(
                    obtenerMensajeError(error, 'No se pudo cargar el estudio.'),
                )
            } finally {
                setCargando(false)
            }
        }

        cargarEstudio()
    }, [estudioId])

    function handleArchivoChange(event: React.ChangeEvent<HTMLInputElement>) {
        const seleccionado = event.target.files?.[0] ?? null
        setError('')
        setMensaje('')

        if (seleccionado) {
            const errorArchivo = validarArchivoEstudio(seleccionado)

            if (errorArchivo) {
                setError(errorArchivo)
                event.target.value = ''
                setArchivo(null)
                return
            }
        }

        setArchivo(seleccionado)
    }

    async function handleAbrirArchivo() {
        if (!estudio?.archivoURL) return

        setError('')
        setAbriendo(true)

        try {
            const { url } = await obtenerUrlArchivo(estudio.id)
            window.open(url, '_blank', 'noopener,noreferrer')
        } catch (error) {
            setError(obtenerMensajeError(error, 'No se pudo abrir el archivo.'))
        } finally {
            setAbriendo(false)
        }
    }

    async function handleReemplazarArchivo(
        event: React.FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault()

        if (!estudio) return

        setError('')
        setMensaje('')

        if (!archivo) {
            setError('Seleccioná un archivo para reemplazar.')
            return
        }

        const errorArchivo = validarArchivoEstudio(archivo)

        if (errorArchivo) {
            setError(errorArchivo)
            return
        }

        setGuardando(true)

        try {
            // El servicio actualizarArchivoEstudio ya no existe más; se usa el endpoint de archivo.
            // Mantenemos la lógica original importando desde el servicio correspondiente.
            const { actualizarArchivoEstudio } =
                await import('../../services/estudioService')
            const actualizado = await actualizarArchivoEstudio(
                estudio.id,
                archivo,
            )

            setEstudio({ ...estudio, archivoURL: actualizado.archivoURL })
            setArchivo(null)
            setMensaje('Archivo actualizado correctamente.')
        } catch (error) {
            setError(
                obtenerMensajeError(error, 'No se pudo actualizar el archivo.'),
            )
        } finally {
            setGuardando(false)
        }
    }

    function handleEditarClick() {
        setEditando(true)
        setError('')
        setMensaje('')
        setTipoEdit(estudio?.tipo ?? '')
        setFechaEdit(estudio?.fecha ?? '')
        setDescripcionEdit(estudio?.descripcion ?? '')
    }

    function cancelarEdicion() {
        setEditando(false)
        setError('')
        setMensaje('')
    }

    async function handleGuardarEdicion(
        event: React.FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault()

        if (!estudio) return

        setError('')
        setMensaje('')

        const datos: Record<string, string> = {}
        if (tipoEdit.trim() !== estudio.tipo) {
            datos.tipo = tipoEdit.trim()
        }
        if (fechaEdit !== estudio.fecha) {
            datos.fecha = fechaEdit
        }
        if (descripcionEdit.trim() !== estudio.descripcion) {
            datos.descripcion = descripcionEdit.trim()
        }

        if (Object.keys(datos).length === 0) {
            setMensaje('No hay cambios para guardar.')
            return
        }

        setGuardandoEdicion(true)

        try {
            const actualizado = await actualizarEstudio(estudio.id, datos)
            setEstudio(actualizado)
            setEditando(false)
            setMensaje('Estudio actualizado correctamente.')
        } catch (error) {
            setError(
                obtenerMensajeError(error, 'No se pudo actualizar el estudio.'),
            )
        } finally {
            setGuardandoEdicion(false)
        }
    }

    async function handleEliminarEstudio() {
        if (
            !window.confirm(
                '¿Estás seguro de eliminar este estudio? Esta acción no se puede deshacer.',
            )
        )
            return

        if (!estudio) return

        setEliminando(true)
        setError('')

        try {
            await eliminarEstudio(estudio.id)
            setMensaje('Estudio eliminado correctamente.')
        } catch (error) {
            setError(
                obtenerMensajeError(error, 'No se pudo eliminar el estudio.'),
            )
        } finally {
            setEliminando(false)
        }
    }

    if (cargando) {
        return <p>Cargando estudio...</p>
    }

    if (!estudio) {
        return (
            <main>
                <p className="mensaje-error">{error}</p>
                <p>
                    <Link to="/estudios">Volver a estudios</Link>
                </p>
            </main>
        )
    }

    return (
        <main>
            <h1>Estudio {estudio.id}</h1>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {mensaje && <p className="mensaje-exito">{mensaje}</p>}

            {puedeEditar && (
                <p>
                    <button
                        type="button"
                        onClick={handleEditarClick}
                        disabled={guardandoEdicion || editando}
                    >
                        {editando ? 'Editando...' : 'Editar estudio'}
                    </button>{' '}
                    <button
                        type="button"
                        onClick={handleEliminarEstudio}
                        disabled={eliminando}
                    >
                        {eliminando ? 'Eliminando...' : 'Eliminar estudio'}
                    </button>
                </p>
            )}

            {editando ? (
                <form onSubmit={handleGuardarEdicion}>
                    <label>
                        Tipo
                        <input
                            value={tipoEdit}
                            onChange={(event) =>
                                setTipoEdit(event.target.value)
                            }
                            maxLength={100}
                            required
                            disabled={guardandoEdicion}
                        />
                    </label>
                    <label>
                        Fecha
                        <input
                            type="date"
                            value={fechaEdit}
                            onChange={(event) =>
                                setFechaEdit(event.target.value)
                            }
                            max={new Date().toISOString().slice(0, 10)}
                            required
                            disabled={guardandoEdicion}
                        />
                    </label>
                    <label>
                        Descripción
                        <textarea
                            value={descripcionEdit}
                            onChange={(event) =>
                                setDescripcionEdit(event.target.value)
                            }
                            rows={4}
                            required
                            disabled={guardandoEdicion}
                        />
                    </label>

                    {error && (
                        <p role="alert" className="mensaje-error">
                            {error}
                        </p>
                    )}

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
                <dl className="datos-estudio">
                    <dt>Paciente</dt>
                    <dd>
                        {estudio.paciente
                            ? `${estudio.paciente.apellido}, ${estudio.paciente.nombre} (DNI ${estudio.paciente.dni})`
                            : `#${estudio.pacienteId}`}
                    </dd>

                    <dt>Tipo</dt>
                    <dd>{estudio.tipo}</dd>

                    <dt>Fecha</dt>
                    <dd>{estudio.fecha}</dd>

                    <dt>Descripción</dt>
                    <dd>{estudio.descripcion}</dd>
                </dl>
            )}

            <section className="seccion-estudio">
                <h2>Archivo</h2>

                {estudio.archivoURL ? (
                    <>
                        <p>El estudio tiene un archivo adjunto.</p>

                        <div className="archivo-acciones">
                            <button
                                type="button"
                                onClick={handleAbrirArchivo}
                                disabled={abriendo}
                            >
                                {abriendo ? 'Abriendo...' : 'Abrir archivo'}
                            </button>
                        </div>
                    </>
                ) : (
                    <p>Sin archivo adjunto.</p>
                )}

                <form onSubmit={handleReemplazarArchivo}>
                    <label>
                        Reemplazar archivo
                        <input
                            type="file"
                            accept={ACEPTAR_ARCHIVO_ESTUDIO}
                            onChange={handleArchivoChange}
                        />
                    </label>

                    <button type="submit" disabled={guardando || !archivo}>
                        {guardando ? 'Subiendo...' : 'Reemplazar archivo'}
                    </button>
                </form>
            </section>

            <section className="seccion-estudio">
                <h2>Autorizaciones</h2>

                {estudio.autorizaciones?.length ? (
                    <table className="tabla-tarjetas">
                        <thead>
                            <tr>
                                <th>Profesional</th>
                                <th>Especialidad</th>
                                <th>Desde</th>
                                <th>Hasta</th>
                                <th>Estado</th>
                            </tr>
                        </thead>

                        <tbody>
                            {estudio.autorizaciones.map((autorizacion) => (
                                <tr key={autorizacion.id}>
                                    <td data-etiqueta="Profesional">
                                        {autorizacion.profesional
                                            ? `${autorizacion.profesional.apellido}, ${autorizacion.profesional.nombre}`
                                            : `#${autorizacion.profesionalId}`}
                                    </td>
                                    <td data-etiqueta="Especialidad">
                                        {autorizacion.profesional
                                            ?.especialidad ?? '-'}
                                    </td>
                                    <td data-etiqueta="Desde">
                                        {autorizacion.fechaAutorizacion}
                                    </td>
                                    <td data-etiqueta="Hasta">
                                        {autorizacion.fechaVencimiento}
                                    </td>
                                    <td
                                        data-etiqueta="Estado"
                                        className={`estado-autorizacion ${
                                            autorizacion.estado === 'DISPONIBLE'
                                                ? 'estado-disponible'
                                                : 'estado-vencido'
                                        }`}
                                    >
                                        {autorizacion.estado}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p>Sin autorizaciones registradas.</p>
                )}
            </section>

            <p>
                <Link to="/estudios">Volver a estudios</Link>
            </p>
        </main>
    )
}
