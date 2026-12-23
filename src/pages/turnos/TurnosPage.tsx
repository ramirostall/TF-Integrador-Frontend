import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerUsuarioGuardado } from '../../services/authService'
import { listarPacientes } from '../../services/pacienteService'
import { listarProfesionales } from '../../services/profesionalService'
import { cancelarTurno, listarTurnos } from '../../services/turnoService'
import type { Paciente } from '../../types/paciente'
import type { Profesional } from '../../types/profesional'
import {
    ESTADOS_CANCELABLES,
    ESTADOS_TURNO,
    type EstadoTurno,
    type FiltrosTurnos,
    type Turno,
} from '../../types/turno'
import { obtenerMensajeError } from '../../utils/errores'
import { type ColumnaCsv, exportarCsv } from '../../utils/exportar'
import { formatearHora, nombreCompleto } from '../../utils/formato'
import { useDebounce } from '../../hooks/useDebounce'

const ELEMENTOS_POR_PAGINA = 10
// El backend responde 400 si la búsqueda supera este largo.
const LARGO_MAXIMO_BUSQUEDA = 100

export function TurnosPage() {
    const rol = obtenerUsuarioGuardado()?.rol
    const esAdmin = rol === 'ADMIN'
    const puedeCancelar = rol === 'ADMIN' || rol === 'PACIENTE'
    const puedePedir = rol === 'ADMIN' || rol === 'PACIENTE'

    const [turnos, setTurnos] = useState<Turno[]>([])
    const [profesionales, setProfesionales] = useState<Profesional[]>([])
    const [pacientes, setPacientes] = useState<Paciente[]>([])
    const [error, setError] = useState('')
    const [mensaje, setMensaje] = useState('')
    // true mientras se recarga por un cambio en los selects de filtros.
    const [recargando, setRecargando] = useState(false)
    const [procesandoId, setProcesandoId] = useState<number | null>(null)
    const [busqueda, setBusqueda] = useState('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    const [filtros, setFiltros] = useState<FiltrosTurnos>({})
    const [paginaActual, setPaginaActual] = useState(1)

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de
    // tipear. Los selects de filtros no pasan por el debounce.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        if (!esAdmin) return

        async function cargarOpcionesFiltros() {
            try {
                const [listaProfesionales, listaPacientes] = await Promise.all([
                    listarProfesionales(),
                    listarPacientes(),
                ])
                setProfesionales(listaProfesionales)
                setPacientes(listaPacientes)
            } catch (error) {
                setError(
                    obtenerMensajeError(
                        error,
                        'No se pudieron cargar los filtros.',
                    ),
                )
            }
        }

        cargarOpcionesFiltros()
    }, [esAdmin])

    useEffect(() => {
        let vigente = true

        async function cargarTurnos() {
            try {
                // La búsqueda viaja junto con los filtros en el mismo GET;
                // undefined hace que axios no mande `busqueda`.
                const datos = await listarTurnos({
                    ...filtros,
                    busqueda: terminoDebounced || undefined,
                })
                if (vigente) {
                    setTurnos(datos)
                    setError('')
                }
            } catch (error) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            error,
                            'No se pudieron cargar los turnos.',
                        ),
                    )
                }
            } finally {
                if (vigente) {
                    setTerminoCargado(terminoDebounced)
                    setRecargando(false)
                }
            }
        }

        cargarTurnos()

        return () => {
            vigente = false
        }
    }, [filtros, terminoDebounced])

    const cargandoInicial = terminoCargado === null
    const cargando = cargandoInicial || recargando
    const buscando = !cargandoInicial && busqueda.trim() !== terminoCargado

    const totalPaginas = Math.max(
        1,
        Math.ceil(turnos.length / ELEMENTOS_POR_PAGINA),
    )

    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const turnosPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        return turnos.slice(inicio, inicio + ELEMENTOS_POR_PAGINA)
    }, [turnos, paginaSegura])

    async function handleCancelarTurno(turno: Turno) {
        if (!window.confirm('¿Seguro que querés cancelar este turno?')) return

        setError('')
        setMensaje('')
        setProcesandoId(turno.id)

        try {
            await cancelarTurno(turno.id)

            setTurnos((actuales) =>
                actuales.map((item) =>
                    item.id === turno.id
                        ? { ...item, estado: 'CANCELADO' as EstadoTurno }
                        : item,
                ),
            )

            setMensaje('Turno cancelado correctamente.')
        } catch (error) {
            setError(
                obtenerMensajeError(error, 'No se pudo cancelar el turno.'),
            )
        } finally {
            setProcesandoId(null)
        }
    }

    function handleCambiarFiltro(campo: keyof FiltrosTurnos, valor: string) {
        setPaginaActual(1)
        setRecargando(true)
        setError('')
        setFiltros((actual) => {
            const siguiente = { ...actual }
            if (valor === '') {
                delete siguiente[campo]
            } else if (campo === 'profesionalId' || campo === 'pacienteId') {
                siguiente[campo] = Number(valor)
            } else if (campo === 'estado') {
                siguiente.estado = valor as EstadoTurno
            } else {
                siguiente.fecha = valor
            }
            return siguiente
        })
    }

    const hayFiltros = Object.keys(filtros).length > 0

    function handleExportar() {
        const columnas: ColumnaCsv<Turno>[] = [
            { titulo: 'ID', valor: (t) => t.id },
            { titulo: 'Fecha', valor: (t) => t.fecha },
            { titulo: 'Hora', valor: (t) => formatearHora(t.hora) },
            {
                titulo: 'Profesional',
                valor: (t) => nombreCompleto(t.profesional),
            },
            {
                titulo: 'Especialidad',
                valor: (t) => t.profesional?.especialidad,
            },
            ...(rol !== 'PACIENTE'
                ? [
                      {
                          titulo: 'Paciente',
                          valor: (t: Turno) => nombreCompleto(t.paciente),
                      },
                  ]
                : []),
            { titulo: 'Motivo', valor: (t) => t.motivo },
            { titulo: 'Estado', valor: (t) => t.estado },
        ]
        exportarCsv('turnos', turnos, columnas)
    }

    return (
        <main>
            <h1>Turnos</h1>

            {puedePedir && (
                <p>
                    <Link to="/turnos/nuevo">Pedir turno</Link>
                </p>
            )}

            {esAdmin && (
                <div className="filtros">
                    <div>
                        <label htmlFor="filtro-profesional">Profesional</label>
                        <select
                            id="filtro-profesional"
                            value={filtros.profesionalId ?? ''}
                            onChange={(e) =>
                                handleCambiarFiltro(
                                    'profesionalId',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="">Todos</option>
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
                    <div>
                        <label htmlFor="filtro-paciente">Paciente</label>
                        <select
                            id="filtro-paciente"
                            value={filtros.pacienteId ?? ''}
                            onChange={(e) =>
                                handleCambiarFiltro(
                                    'pacienteId',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="">Todos</option>
                            {pacientes.map((paciente) => (
                                <option key={paciente.id} value={paciente.id}>
                                    {nombreCompleto(paciente)}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="filtro-estado">Estado</label>
                        <select
                            id="filtro-estado"
                            value={filtros.estado ?? ''}
                            onChange={(e) =>
                                handleCambiarFiltro('estado', e.target.value)
                            }
                        >
                            <option value="">Todos</option>
                            {ESTADOS_TURNO.map((estado) => (
                                <option key={estado} value={estado}>
                                    {estado}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="filtro-fecha">Fecha</label>
                        <input
                            id="filtro-fecha"
                            type="date"
                            value={filtros.fecha ?? ''}
                            onChange={(e) =>
                                handleCambiarFiltro('fecha', e.target.value)
                            }
                        />
                    </div>
                </div>
            )}

            {!cargandoInicial && (
                <div className="barra-busqueda">
                    <input
                        type="search"
                        placeholder={
                            rol === 'PACIENTE'
                                ? 'Buscar por profesional, especialidad, motivo, estado o fecha...'
                                : 'Buscar por profesional, paciente, especialidad, motivo, estado o fecha...'
                        }
                        value={busqueda}
                        maxLength={LARGO_MAXIMO_BUSQUEDA}
                        onChange={(e) => {
                            setBusqueda(e.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar turnos"
                    />
                    <button
                        type="button"
                        disabled={turnos.length === 0}
                        onClick={handleExportar}
                    >
                        Exportar CSV
                    </button>
                    {buscando && <span aria-live="polite"> Buscando...</span>}
                </div>
            )}

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {mensaje && <p className="mensaje-exito">{mensaje}</p>}

            {cargando ? (
                <p>Cargando turnos...</p>
            ) : turnos.length === 0 ? (
                !error &&
                (terminoCargado ? (
                    <p>No se encontraron turnos para «{terminoCargado}».</p>
                ) : (
                    <p>
                        {hayFiltros
                            ? 'No hay turnos con esos filtros.'
                            : 'No hay turnos registrados.'}
                    </p>
                ))
            ) : (
                <>
                    <table className="tabla-tarjetas">
                        <thead>
                            <tr>
                                <th>Fecha</th>
                                <th>Hora</th>
                                <th>Profesional</th>
                                {rol !== 'PACIENTE' && <th>Paciente</th>}
                                <th>Motivo</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>
                            {turnosPaginados.map((turno) => (
                                <tr key={turno.id}>
                                    <td data-etiqueta="Fecha">{turno.fecha}</td>
                                    <td data-etiqueta="Hora">
                                        {formatearHora(turno.hora)}
                                    </td>
                                    <td data-etiqueta="Profesional">
                                        {nombreCompleto(turno.profesional)}
                                        {turno.profesional?.especialidad &&
                                            ` (${turno.profesional.especialidad})`}
                                    </td>
                                    {rol !== 'PACIENTE' && (
                                        <td data-etiqueta="Paciente">
                                            {nombreCompleto(turno.paciente)}
                                        </td>
                                    )}
                                    <td data-etiqueta="Motivo">
                                        {turno.motivo}
                                    </td>
                                    <td data-etiqueta="Estado">
                                        <span
                                            className={`estado-${turno.estado.toLowerCase()}`}
                                        >
                                            {turno.estado}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="acciones">
                                            <Link to={`/turnos/${turno.id}`}>
                                                Ver
                                            </Link>

                                            {puedeCancelar &&
                                                ESTADOS_CANCELABLES.includes(
                                                    turno.estado,
                                                ) && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleCancelarTurno(
                                                                turno,
                                                            )
                                                        }
                                                        disabled={
                                                            procesandoId ===
                                                            turno.id
                                                        }
                                                    >
                                                        Cancelar
                                                    </button>
                                                )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            marginTop: '16px',
                            flexWrap: 'wrap',
                        }}
                    >
                        <p>
                            Mostrando{' '}
                            {(paginaSegura - 1) * ELEMENTOS_POR_PAGINA + 1} -{' '}
                            {Math.min(
                                paginaSegura * ELEMENTOS_POR_PAGINA,
                                turnos.length,
                            )}{' '}
                            de {turnos.length} resultados
                        </p>

                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                            }}
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    setPaginaActual((pagina) =>
                                        Math.max(1, pagina - 1),
                                    )
                                }
                                disabled={paginaSegura <= 1}
                            >
                                Anterior
                            </button>
                            <span>
                                Página {paginaSegura} de {totalPaginas}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setPaginaActual((pagina) =>
                                        Math.min(totalPaginas, pagina + 1),
                                    )
                                }
                                disabled={paginaSegura >= totalPaginas}
                            >
                                Siguiente
                            </button>
                        </div>
                    </div>
                </>
            )}
        </main>
    )
}
