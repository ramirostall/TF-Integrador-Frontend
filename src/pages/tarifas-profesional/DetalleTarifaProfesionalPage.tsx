import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
    modificarTarifaProfesional,
    obtenerTarifaProfesionalPorId,
} from '../../services/tarifaProfesionalService'
import { listarProfesionales } from '../../services/profesionalService'
import { obtenerUsuarioGuardado } from '../../services/authService'
import type {
    ActualizarTarifaProfesional,
    TarifaProfesional,
} from '../../types/tarifaProfesional'
import type { Profesional } from '../../types/profesional'
import type { TipoEspacio } from '../../types/espacio'
import { fechaHoy, nombreCompleto } from '../../utils/formato'
import { obtenerMensajeError } from '../../utils/errores'

const TIPOS: TipoEspacio[] = ['CONSULTORIO', 'GIMNASIO']

function etiquetaTipo(tipo: TipoEspacio) {
    return tipo === 'CONSULTORIO' ? 'Consultorio' : 'Gimnasio'
}

function esPrecioValido(valor: string) {
    return /^\d+(\.\d{1,2})?$/.test(valor) && Number(valor) > 0
}

function esFechaValida(valor: string) {
    return /^\d{4}-\d{2}-\d{2}$/.test(valor)
}

export function DetalleTarifaProfesionalPage() {
    const { id } = useParams()
    const tarifaId = Number(id)

    const esAdmin = obtenerUsuarioGuardado()?.rol === 'ADMIN'

    const [tarifa, setTarifa] = useState<TarifaProfesional | null>(null)
    const [profesionales, setProfesionales] = useState<Profesional[]>([])
    const [especialidad, setEspecialidad] = useState('')
    const [profesionalId, setProfesionalId] = useState('')
    const [tipoEspacio, setTipoEspacio] = useState<TipoEspacio>('CONSULTORIO')
    const [precioPorHora, setPrecioPorHora] = useState('')
    const [fechaDesde, setFechaDesde] = useState('')
    const [fechaHasta, setFechaHasta] = useState('')
    const [error, setError] = useState(
        Number.isNaN(tarifaId) ? 'ID de tarifa inválido.' : '',
    )
    const [mensaje, setMensaje] = useState('')
    const [cargando, setCargando] = useState(!Number.isNaN(tarifaId))
    const [guardando, setGuardando] = useState(false)
    const [procesando, setProcesando] = useState(false)

    function aplicar(datos: TarifaProfesional) {
        setTarifa(datos)
        setEspecialidad(datos.especialidad ?? '')
        setProfesionalId(datos.profesionalId ? String(datos.profesionalId) : '')
        setTipoEspacio(datos.tipoEspacio)
        setPrecioPorHora(datos.precioPorHora)
        setFechaDesde(datos.fechaDesde)
        setFechaHasta(datos.fechaHasta ?? '')
    }

    useEffect(() => {
        if (Number.isNaN(tarifaId)) return

        async function cargar() {
            try {
                aplicar(await obtenerTarifaProfesionalPorId(tarifaId))
            } catch (err) {
                setError(
                    obtenerMensajeError(err, 'No se pudo cargar la tarifa.'),
                )
            } finally {
                setCargando(false)
            }
        }

        cargar()
    }, [tarifaId])

    useEffect(() => {
        if (!esAdmin) return

        async function cargar() {
            try {
                setProfesionales(await listarProfesionales())
            } catch {
                setError('No se pudieron cargar los profesionales.')
            }
        }

        cargar()
    }, [esAdmin])

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!tarifa) return

        setError('')
        setMensaje('')

        if (!esPrecioValido(precioPorHora)) {
            setError(
                'El precio por hora debe ser un número mayor a 0 con hasta 2 decimales.',
            )
            return
        }
        if (!esFechaValida(fechaDesde)) {
            setError('La fecha de inicio debe tener formato YYYY-MM-DD.')
            return
        }
        if (fechaHasta && !esFechaValida(fechaHasta)) {
            setError('La fecha de fin debe tener formato YYYY-MM-DD.')
            return
        }
        if (fechaHasta && fechaDesde > fechaHasta) {
            setError(
                'La fecha de inicio no puede ser posterior a la fecha de fin.',
            )
            return
        }

        const datos: ActualizarTarifaProfesional = {
            tipoEspacio,
            precioPorHora,
            fechaDesde,
            fechaHasta: fechaHasta || null,
        }

        if (tarifa.alcance === 'ESPECIALIDAD') {
            if (!especialidad.trim()) {
                setError('Ingresá la especialidad.')
                return
            }
            datos.especialidad = especialidad.trim()
        } else {
            if (!profesionalId) {
                setError('Seleccioná un profesional.')
                return
            }
            datos.profesionalId = Number(profesionalId)
        }

        setGuardando(true)
        try {
            aplicar(await modificarTarifaProfesional(tarifa.id, datos))
            setMensaje('Tarifa actualizada correctamente.')
        } catch (err) {
            setError(
                obtenerMensajeError(err, 'No se pudo actualizar la tarifa.'),
            )
        } finally {
            setGuardando(false)
        }
    }

    async function ejecutarCambioVigencia(fecha: string | null) {
        if (!tarifa) return

        const confirmacion =
            fecha === null ? '¿Reactivar la tarifa?' : '¿Dar de baja la tarifa?'

        if (!window.confirm(confirmacion)) return

        setError('')
        setMensaje('')
        setProcesando(true)
        try {
            aplicar(
                await modificarTarifaProfesional(tarifa.id, {
                    fechaHasta: fecha,
                }),
            )
            setMensaje(
                fecha === null
                    ? 'Tarifa reactivada correctamente.'
                    : 'Tarifa dada de baja correctamente.',
            )
        } catch (err) {
            setError(
                obtenerMensajeError(
                    err,
                    'No se pudo cambiar la vigencia de la tarifa.',
                ),
            )
        } finally {
            setProcesando(false)
        }
    }

    if (cargando) return <p>Cargando tarifa...</p>

    if (!tarifa) {
        return (
            <main>
                {error && (
                    <p role="alert" className="mensaje-error">
                        {error}
                    </p>
                )}
                <p>
                    <Link to="/tarifas-profesional">Volver al listado</Link>
                </p>
            </main>
        )
    }

    return (
        <main>
            <h1>Tarifa #{tarifa.id}</h1>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {mensaje && <p className="mensaje-exito">{mensaje}</p>}

            <dl className="datos-estudio">
                <dt>Alcance</dt>
                <dd>
                    {tarifa.alcance === 'ESPECIALIDAD'
                        ? 'Especialidad'
                        : 'Profesional'}
                </dd>
                <dt>Profesional / Especialidad</dt>
                <dd>
                    {tarifa.profesional
                        ? nombreCompleto(tarifa.profesional)
                        : (tarifa.especialidad ?? '-')}
                </dd>
                <dt>Tipo de espacio</dt>
                <dd>{etiquetaTipo(tarifa.tipoEspacio)}</dd>
                <dt>Precio por hora</dt>
                <dd>{tarifa.precioPorHora}</dd>
                <dt>Desde</dt>
                <dd>{tarifa.fechaDesde}</dd>
                <dt>Hasta</dt>
                <dd>{tarifa.fechaHasta ?? '-'}</dd>
                <dt>Estado</dt>
                <dd>
                    {tarifa.fechaHasta === null ? 'Vigente' : 'Dada de baja'}
                </dd>
            </dl>

            {esAdmin && (
                <form onSubmit={handleSubmit}>
                    <h2>Editar tarifa</h2>

                    {tarifa.alcance === 'ESPECIALIDAD' ? (
                        <div>
                            <label htmlFor="especialidad">Especialidad</label>
                            <input
                                id="especialidad"
                                value={especialidad}
                                required
                                onChange={(event) =>
                                    setEspecialidad(event.target.value)
                                }
                            />
                        </div>
                    ) : (
                        <div>
                            <label htmlFor="profesionalId">Profesional</label>
                            <select
                                id="profesionalId"
                                value={profesionalId}
                                required
                                onChange={(event) =>
                                    setProfesionalId(event.target.value)
                                }
                            >
                                <option value="">
                                    Seleccionar profesional
                                </option>
                                {profesionales.map((profesional) => (
                                    <option
                                        key={profesional.id}
                                        value={profesional.id}
                                    >
                                        {nombreCompleto(profesional)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div>
                        <label htmlFor="tipoEspacio">Tipo de espacio</label>
                        <select
                            id="tipoEspacio"
                            value={tipoEspacio}
                            onChange={(event) =>
                                setTipoEspacio(
                                    event.target.value as TipoEspacio,
                                )
                            }
                        >
                            {TIPOS.map((opcion) => (
                                <option key={opcion} value={opcion}>
                                    {etiquetaTipo(opcion)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="precioPorHora">Precio por hora</label>
                        <input
                            id="precioPorHora"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={precioPorHora}
                            required
                            onChange={(event) =>
                                setPrecioPorHora(event.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label htmlFor="fechaDesde">Fecha de inicio</label>
                        <input
                            id="fechaDesde"
                            type="date"
                            value={fechaDesde}
                            required
                            onChange={(event) =>
                                setFechaDesde(event.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label htmlFor="fechaHasta">
                            Fecha de fin (opcional)
                        </label>
                        <input
                            id="fechaHasta"
                            type="date"
                            value={fechaHasta}
                            onChange={(event) =>
                                setFechaHasta(event.target.value)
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
                        onClick={() =>
                            ejecutarCambioVigencia(
                                tarifa.fechaHasta === null ? fechaHoy() : null,
                            )
                        }
                        disabled={procesando}
                    >
                        {tarifa.fechaHasta === null
                            ? 'Dar de baja'
                            : 'Reactivar'}
                    </button>
                </p>
            )}

            <p>
                <Link to="/tarifas-profesional">Volver al listado</Link>
            </p>
        </main>
    )
}
