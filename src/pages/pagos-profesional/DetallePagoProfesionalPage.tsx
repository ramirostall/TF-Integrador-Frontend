import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
    modificarPagoProfesional,
    obtenerPagoProfesionalPorId,
    recalcularPagoProfesional,
} from '../../services/pagoProfesionalService'
import { obtenerUsuarioGuardado } from '../../services/authService'
import type {
    ActualizarPagoProfesional,
    PagoProfesional,
} from '../../types/pagoProfesional'
import type { TipoEspacio } from '../../types/espacio'
import { nombreCompleto } from '../../utils/formato'
import { obtenerMensajeError } from '../../utils/errores'

function etiquetaTipo(tipo: TipoEspacio) {
    return tipo === 'CONSULTORIO' ? 'Consultorio' : 'Gimnasio'
}

function esMontoValido(valor: string) {
    return /^\d+(\.\d{1,2})?$/.test(valor) && Number(valor) > 0
}

function esFechaValida(valor: string) {
    return /^\d{4}-\d{2}-\d{2}$/.test(valor)
}

export function DetallePagoProfesionalPage() {
    const { id } = useParams()
    const pagoId = Number(id)

    const esAdmin = obtenerUsuarioGuardado()?.rol === 'ADMIN'

    const [pago, setPago] = useState<PagoProfesional | null>(null)
    const [montoConfirmado, setMontoConfirmado] = useState('')
    const [comentario, setComentario] = useState('')
    const [fechaPago, setFechaPago] = useState('')
    const [error, setError] = useState(
        Number.isNaN(pagoId) ? 'ID de pago inválido.' : '',
    )
    const [mensaje, setMensaje] = useState('')
    const [cargando, setCargando] = useState(!Number.isNaN(pagoId))
    const [guardando, setGuardando] = useState(false)
    const [recalculando, setRecalculando] = useState(false)

    function aplicar(datos: PagoProfesional) {
        setPago(datos)
        setMontoConfirmado(datos.montoConfirmado)
        setComentario(datos.comentario ?? '')
        setFechaPago(datos.fechaPago)
    }

    useEffect(() => {
        if (Number.isNaN(pagoId)) return

        async function cargar() {
            try {
                aplicar(await obtenerPagoProfesionalPorId(pagoId))
            } catch (err) {
                setError(obtenerMensajeError(err, 'No se pudo cargar el pago.'))
            } finally {
                setCargando(false)
            }
        }

        cargar()
    }, [pagoId])

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!pago) return

        setError('')
        setMensaje('')

        if (!esMontoValido(montoConfirmado)) {
            setError(
                'El monto confirmado debe ser mayor a 0 con hasta 2 decimales.',
            )
            return
        }
        if (!esFechaValida(fechaPago)) {
            setError('La fecha de pago debe tener formato YYYY-MM-DD.')
            return
        }

        const datos: ActualizarPagoProfesional = {
            montoConfirmado,
            comentario: comentario.trim() || null,
            fechaPago,
        }

        setGuardando(true)
        try {
            aplicar(await modificarPagoProfesional(pago.id, datos))
            setMensaje('Pago actualizado correctamente.')
        } catch (err) {
            setError(obtenerMensajeError(err, 'No se pudo actualizar el pago.'))
        } finally {
            setGuardando(false)
        }
    }

    async function handleRecalcular() {
        if (!pago) return
        if (!window.confirm('¿Recalcular el pago?')) return

        setError('')
        setMensaje('')
        setRecalculando(true)
        try {
            aplicar(await recalcularPagoProfesional(pago.id))
            setMensaje('Pago recalculado correctamente.')
        } catch (err) {
            setError(obtenerMensajeError(err, 'No se pudo recalcular el pago.'))
        } finally {
            setRecalculando(false)
        }
    }

    if (cargando) return <p>Cargando pago...</p>

    if (!pago) {
        return (
            <main>
                {error && (
                    <p role="alert" className="mensaje-error">
                        {error}
                    </p>
                )}
                <p>
                    <Link to="/pagos-profesional">Volver al listado</Link>
                </p>
            </main>
        )
    }

    return (
        <main>
            <h1>Pago #{pago.id}</h1>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {mensaje && <p className="mensaje-exito">{mensaje}</p>}

            <dl className="datos-estudio">
                <dt>Profesional</dt>
                <dd>{nombreCompleto(pago.profesional)}</dd>
                <dt>Periodo</dt>
                <dd>{pago.periodo}</dd>
                <dt>Tipo de espacio</dt>
                <dd>{etiquetaTipo(pago.tipoEspacio)}</dd>
                <dt>Horas calculadas</dt>
                <dd>{pago.horasCalculadas}</dd>
                <dt>Monto calculado</dt>
                <dd>{pago.montoCalculado ?? '-'}</dd>
                <dt>Monto confirmado</dt>
                <dd>{pago.montoConfirmado}</dd>
                <dt>Comentario</dt>
                <dd>{pago.comentario ?? '-'}</dd>
                <dt>Estado</dt>
                <dd>
                    <span className="estado-disponible">{pago.estado}</span>
                </dd>
                <dt>Fecha de pago</dt>
                <dd>{pago.fechaPago}</dd>
                <dt>Confirmado por</dt>
                <dd>{pago.confirmadoPor?.email ?? '-'}</dd>
                <dt>Creado</dt>
                <dd>{pago.createdAt}</dd>
                <dt>Actualizado</dt>
                <dd>{pago.updatedAt}</dd>
            </dl>

            {esAdmin && (
                <form onSubmit={handleSubmit}>
                    <h2>Corregir pago</h2>

                    <div>
                        <label htmlFor="montoConfirmado">
                            Monto confirmado
                        </label>
                        <input
                            id="montoConfirmado"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={montoConfirmado}
                            required
                            onChange={(event) =>
                                setMontoConfirmado(event.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label htmlFor="comentario">Comentario</label>
                        <input
                            id="comentario"
                            value={comentario}
                            onChange={(event) =>
                                setComentario(event.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label htmlFor="fechaPago">Fecha de pago</label>
                        <input
                            id="fechaPago"
                            type="date"
                            value={fechaPago}
                            required
                            onChange={(event) =>
                                setFechaPago(event.target.value)
                            }
                        />
                    </div>

                    <button type="submit" disabled={guardando}>
                        {guardando ? 'Guardando...' : 'Guardar cambios'}
                    </button>
                </form>
            )}

            {esAdmin && (
                <p>
                    <button
                        type="button"
                        onClick={handleRecalcular}
                        disabled={recalculando}
                    >
                        {recalculando ? 'Recalculando...' : 'Recalcular pago'}
                    </button>
                </p>
            )}

            <p>
                <Link to="/pagos-profesional">Volver al listado</Link>
            </p>
        </main>
    )
}
