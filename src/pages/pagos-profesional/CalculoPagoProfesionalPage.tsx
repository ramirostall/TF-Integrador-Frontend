import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    calcularPagoProfesional,
    crearPagoProfesional,
} from '../../services/pagoProfesionalService'
import { listarProfesionales } from '../../services/profesionalService'
import { obtenerUsuarioGuardado } from '../../services/authService'
import type {
    FiltrosCalculoPagoProfesional,
    ItemCalculoPagoProfesional,
    ResultadoCalculoPagoProfesional,
} from '../../types/pagoProfesional'
import type { Profesional } from '../../types/profesional'
import type { TipoEspacio } from '../../types/espacio'
import { nombreCompleto } from '../../utils/formato'
import { obtenerMensajeError } from '../../utils/errores'

const TIPOS: TipoEspacio[] = ['CONSULTORIO', 'GIMNASIO']

type Confirmacion = {
    montoConfirmado: string
    comentario: string
    fechaPago: string
}

function etiquetaTipo(tipo: TipoEspacio) {
    return tipo === 'CONSULTORIO' ? 'Consultorio' : 'Gimnasio'
}

function periodoActual() {
    const ahora = new Date()
    const mes = String(ahora.getMonth() + 1).padStart(2, '0')
    return `${ahora.getFullYear()}-${mes}`
}

function ultimoDiaDelPeriodo(periodo: string) {
    const [anio, mes] = periodo.split('-').map(Number)
    const ultimo = new Date(anio, mes, 0).getDate()
    return `${periodo}-${String(ultimo).padStart(2, '0')}`
}

export function CalculoPagoProfesionalPage() {
    const navigate = useNavigate()
    const usuario = obtenerUsuarioGuardado()
    const esAdmin = usuario?.rol === 'ADMIN'

    const [profesionales, setProfesionales] = useState<Profesional[]>([])
    const [profesionalId, setProfesionalId] = useState(
        esAdmin ? '' : String(usuario?.id ?? ''),
    )
    const [periodo, setPeriodo] = useState(periodoActual())
    const [tipoEspacio, setTipoEspacio] = useState<'' | TipoEspacio>('')
    const [resultado, setResultado] =
        useState<ResultadoCalculoPagoProfesional | null>(null)
    const [confirmaciones, setConfirmaciones] = useState<
        Record<string, Confirmacion>
    >({})
    const [error, setError] = useState('')
    const [calculando, setCalculando] = useState(false)
    const [confirmando, setConfirmando] = useState<string | null>(null)

    useEffect(() => {
        if (!esAdmin) return

        async function cargar() {
            try {
                const datos = await listarProfesionales()
                setProfesionales(datos)
                setProfesionalId(
                    (actual) => actual || String(datos[0]?.id ?? ''),
                )
            } catch {
                setError('No se pudieron cargar los profesionales.')
            }
        }

        cargar()
    }, [esAdmin])

    async function handleCalcular(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setResultado(null)

        if (!profesionalId) {
            setError('Seleccioná un profesional.')
            return
        }
        if (!/^\d{4}-\d{2}$/.test(periodo)) {
            setError('El periodo debe tener formato YYYY-MM.')
            return
        }

        const filtros: FiltrosCalculoPagoProfesional = {
            profesionalId: Number(profesionalId),
            periodo,
        }
        if (tipoEspacio) filtros.tipoEspacio = tipoEspacio

        setCalculando(true)
        try {
            const datos = await calcularPagoProfesional(filtros)
            setResultado(datos)
            setConfirmaciones(
                Object.fromEntries(
                    datos.items.map((item) => [
                        item.tipoEspacio,
                        {
                            montoConfirmado: item.montoCalculado ?? '',
                            comentario: '',
                            fechaPago: ultimoDiaDelPeriodo(periodo),
                        },
                    ]),
                ),
            )
        } catch (err) {
            setError(obtenerMensajeError(err, 'No se pudo calcular el pago.'))
        } finally {
            setCalculando(false)
        }
    }

    function actualizarConfirmacion(
        tipo: TipoEspacio,
        campo: keyof Confirmacion,
        valor: string,
    ) {
        setConfirmaciones((prev) => ({
            ...prev,
            [tipo]: {
                montoConfirmado:
                    campo === 'montoConfirmado'
                        ? valor
                        : (prev[tipo]?.montoConfirmado ?? ''),
                comentario:
                    campo === 'comentario'
                        ? valor
                        : (prev[tipo]?.comentario ?? ''),
                fechaPago:
                    campo === 'fechaPago'
                        ? valor
                        : (prev[tipo]?.fechaPago ??
                          ultimoDiaDelPeriodo(periodo)),
            },
        }))
    }

    async function handleConfirmar(item: ItemCalculoPagoProfesional) {
        const conf = confirmaciones[item.tipoEspacio]
        if (!conf) return

        setError('')

        if (
            !/^\d+(\.\d{1,2})?$/.test(conf.montoConfirmado) ||
            Number(conf.montoConfirmado) <= 0
        ) {
            setError(
                'El monto confirmado debe ser mayor a 0 con hasta 2 decimales.',
            )
            return
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(conf.fechaPago)) {
            setError('La fecha de pago debe tener formato YYYY-MM-DD.')
            return
        }

        setConfirmando(item.tipoEspacio)
        try {
            const pago = await crearPagoProfesional({
                profesionalId: Number(profesionalId),
                periodo,
                tipoEspacio: item.tipoEspacio,
                horasCalculadas: item.horasCalculadas,
                montoCalculado: item.montoCalculado,
                montoConfirmado: conf.montoConfirmado,
                comentario: conf.comentario || null,
                fechaPago: conf.fechaPago,
            })
            navigate(`/pagos-profesional/${pago.id}`)
        } catch (err) {
            setError(obtenerMensajeError(err, 'No se pudo registrar el pago.'))
        } finally {
            setConfirmando(null)
        }
    }

    return (
        <main>
            <h1>Cálculo de pagos de profesionales</h1>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            <form onSubmit={handleCalcular}>
                {esAdmin ? (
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
                            <option value="">Seleccionar profesional</option>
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
                ) : (
                    <p>Profesional #{profesionalId}</p>
                )}

                <div>
                    <label htmlFor="periodo">Periodo</label>
                    <input
                        id="periodo"
                        type="month"
                        value={periodo}
                        required
                        onChange={(event) => setPeriodo(event.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="tipoEspacio">Tipo de espacio</label>
                    <select
                        id="tipoEspacio"
                        value={tipoEspacio}
                        onChange={(event) =>
                            setTipoEspacio(
                                event.target.value as '' | TipoEspacio,
                            )
                        }
                    >
                        <option value="">Ambos espacios</option>
                        {TIPOS.map((opcion) => (
                            <option key={opcion} value={opcion}>
                                {etiquetaTipo(opcion)}
                            </option>
                        ))}
                    </select>
                </div>

                <button type="submit" disabled={calculando}>
                    {calculando ? 'Calculando...' : 'Calcular'}
                </button>
            </form>

            {resultado && (
                <section>
                    <h2>Resultado para {resultado.periodo}</h2>

                    {resultado.items.length === 0 ? (
                        <p>No hay datos para el periodo seleccionado.</p>
                    ) : (
                        resultado.items.map((item) => {
                            const conf = confirmaciones[item.tipoEspacio]

                            return (
                                <section key={item.tipoEspacio}>
                                    <h3>{etiquetaTipo(item.tipoEspacio)}</h3>

                                    <dl className="datos-estudio">
                                        <dt>Horas calculadas</dt>
                                        <dd>{item.horasCalculadas}</dd>
                                        <dt>Monto calculado</dt>
                                        <dd>{item.montoCalculado ?? '-'}</dd>
                                        <dt>Tarifa vigente al cierre</dt>
                                        <dd>
                                            {item.tarifaAplicada
                                                ?.precioPorHora ?? '-'}
                                        </dd>
                                    </dl>

                                    {item.observaciones.map((observacion) => (
                                        <p key={observacion} role="status">
                                            {observacion}
                                        </p>
                                    ))}

                                    {item.detalle.length > 0 && (
                                        <table className="tabla-tarjetas">
                                            <thead>
                                                <tr>
                                                    <th>Asignación</th>
                                                    <th>Fecha / Día</th>
                                                    <th>Horario</th>
                                                    <th>Horas</th>
                                                    <th>Monto</th>
                                                    <th>Tarifa</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {item.detalle.map((detalle) => (
                                                    <tr
                                                        key={
                                                            detalle.asignacionId
                                                        }
                                                    >
                                                        <td data-etiqueta="Asignación">
                                                            {
                                                                detalle.asignacionId
                                                            }
                                                        </td>
                                                        <td data-etiqueta="Fecha / Día">
                                                            {detalle.fecha ??
                                                                detalle.diaSemana ??
                                                                '-'}
                                                        </td>
                                                        <td data-etiqueta="Horario">
                                                            {detalle.horaInicio}{' '}
                                                            - {detalle.horaFin}
                                                        </td>
                                                        <td data-etiqueta="Horas">
                                                            {detalle.horas}
                                                        </td>
                                                        <td data-etiqueta="Monto">
                                                            {detalle.monto ??
                                                                '-'}
                                                        </td>
                                                        <td data-etiqueta="Tarifa">
                                                            {detalle.tarifaId ??
                                                                '-'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}

                                    {esAdmin && conf && (
                                        <form
                                            onSubmit={(event) => {
                                                event.preventDefault()
                                                handleConfirmar(item)
                                            }}
                                        >
                                            <h4>
                                                Confirmar pago de{' '}
                                                {etiquetaTipo(item.tipoEspacio)}
                                            </h4>

                                            <div>
                                                <label
                                                    htmlFor={`monto-${item.tipoEspacio}`}
                                                >
                                                    Monto confirmado
                                                </label>
                                                <input
                                                    id={`monto-${item.tipoEspacio}`}
                                                    type="number"
                                                    min="0.01"
                                                    step="0.01"
                                                    value={conf.montoConfirmado}
                                                    required
                                                    onChange={(event) =>
                                                        actualizarConfirmacion(
                                                            item.tipoEspacio,
                                                            'montoConfirmado',
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor={`comentario-${item.tipoEspacio}`}
                                                >
                                                    Comentario
                                                </label>
                                                <input
                                                    id={`comentario-${item.tipoEspacio}`}
                                                    value={conf.comentario}
                                                    onChange={(event) =>
                                                        actualizarConfirmacion(
                                                            item.tipoEspacio,
                                                            'comentario',
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor={`fechaPago-${item.tipoEspacio}`}
                                                >
                                                    Fecha de pago
                                                </label>
                                                <input
                                                    id={`fechaPago-${item.tipoEspacio}`}
                                                    type="date"
                                                    value={conf.fechaPago}
                                                    required
                                                    onChange={(event) =>
                                                        actualizarConfirmacion(
                                                            item.tipoEspacio,
                                                            'fechaPago',
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={confirmando !== null}
                                            >
                                                {confirmando ===
                                                item.tipoEspacio
                                                    ? 'Confirmando...'
                                                    : 'Confirmar pago'}
                                            </button>
                                        </form>
                                    )}
                                </section>
                            )
                        })
                    )}
                </section>
            )}

            <p>
                <Link to="/pagos-profesional">Ir al historial de pagos</Link>
            </p>
        </main>
    )
}
