import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { desactivarAgenda, listarAgendas } from '../../services/agendaService'
import { obtenerUsuarioGuardado } from '../../services/authService'
import type {
    Agenda,
    DiaSemana,
    FiltrosAgenda,
    ProfesionalAgenda,
} from '../../types/agenda'
import { obtenerMensajeError } from '../../utils/errores'
import { exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'

const ELEMENTOS_POR_PAGINA = 10
const LARGO_MAXIMO_BUSQUEDA = 100
const ORDEN_DIAS: DiaSemana[] = [
    'LUNES',
    'MARTES',
    'MIERCOLES',
    'JUEVES',
    'VIERNES',
    'SABADO',
    'DOMINGO',
]

interface GrupoProfesional {
    profesional: ProfesionalAgenda
    agendas: Agenda[]
}

export function AgendasPage() {
    const [agendas, setAgendas] = useState<Agenda[]>([])
    const [busqueda, setBusqueda] = useState('')
    const [filtros, setFiltros] = useState<FiltrosAgenda>({})
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    // true mientras se recarga por un cambio en los selects de filtros.
    const [recargando, setRecargando] = useState(false)
    const [paginaActual, setPaginaActual] = useState(1)
    const [error, setError] = useState('')
    const [desactivando, setDesactivando] = useState<number | null>(null)

    const usuario = obtenerUsuarioGuardado()
    const esAdmin = usuario?.rol === 'ADMIN'
    const esPaciente = usuario?.rol === 'PACIENTE'

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de
    // tipear. Los selects de filtros no pasan por el debounce.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        let vigente = true

        async function cargarAgendas() {
            try {
                const datos = await listarAgendas({
                    ...filtros,
                    busqueda: terminoDebounced || undefined,
                })
                if (vigente) {
                    setAgendas(datos)
                    setError('')
                }
            } catch (err) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            err,
                            'No se pudieron cargar las agendas.',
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

        cargarAgendas()

        return () => {
            vigente = false
        }
    }, [filtros, terminoDebounced])

    const cargandoInicial = terminoCargado === null
    const cargando = cargandoInicial || recargando
    const buscando = !cargandoInicial && busqueda.trim() !== terminoCargado

    const grupos = useMemo(() => {
        const mapa = new Map<number, GrupoProfesional>()

        for (const agenda of agendas) {
            const grupo = mapa.get(agenda.profesionalId)

            if (grupo) {
                grupo.agendas.push(agenda)
            } else {
                mapa.set(agenda.profesionalId, {
                    profesional: agenda.profesional,
                    agendas: [agenda],
                })
            }
        }

        return Array.from(mapa.values())
            .map((grupo) => ({
                ...grupo,
                agendas: [...grupo.agendas].sort((a, b) => {
                    const porDia =
                        ORDEN_DIAS.indexOf(a.diaSemana) -
                        ORDEN_DIAS.indexOf(b.diaSemana)

                    return porDia !== 0
                        ? porDia
                        : a.horaInicio.localeCompare(b.horaInicio)
                }),
            }))
            .sort((a, b) =>
                `${a.profesional.apellido} ${a.profesional.nombre}`.localeCompare(
                    `${b.profesional.apellido} ${b.profesional.nombre}`,
                ),
            )
    }, [agendas])

    const totalPaginas = Math.max(
        1,
        Math.ceil(grupos.length / ELEMENTOS_POR_PAGINA),
    )
    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const gruposPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        return grupos.slice(inicio, inicio + ELEMENTOS_POR_PAGINA)
    }, [grupos, paginaSegura])

    function handleCambiarDia(valor: string) {
        setPaginaActual(1)
        setRecargando(true)
        setError('')
        setFiltros((actual) => {
            const siguiente = { ...actual }
            if (valor === '') {
                delete siguiente.diaSemana
            } else {
                siguiente.diaSemana = valor as DiaSemana
            }
            return siguiente
        })
    }

    const hayFiltros = Object.keys(filtros).length > 0

    async function manejarDesactivar(id: number) {
        if (
            !window.confirm(
                '¿Desactivar la agenda y cancelar sus turnos futuros?',
            )
        ) {
            return
        }

        setDesactivando(id)
        setError('')

        try {
            await desactivarAgenda(id, true)
            setAgendas((prev) =>
                prev.map((agenda) =>
                    agenda.id === id ? { ...agenda, activo: false } : agenda,
                ),
            )
        } catch (err) {
            setError(
                obtenerMensajeError(err, 'No se pudo desactivar la agenda.'),
            )
        } finally {
            setDesactivando(null)
        }
    }

    return (
        <main>
            <h1>Agendas</h1>

            {esAdmin && (
                <p>
                    <Link to="/agendas/nuevo">Nueva agenda</Link>
                </p>
            )}

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {!cargandoInicial && (
                <div style={{ marginTop: '16px', marginBottom: '12px' }}>
                    <input
                        type="search"
                        placeholder="Buscar por ID, profesional, especialidad o matrícula..."
                        value={busqueda}
                        maxLength={LARGO_MAXIMO_BUSQUEDA}
                        onChange={(event) => {
                            setBusqueda(event.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar agendas"
                        style={{ maxWidth: '400px' }}
                    />
                    <select
                        aria-label="Día"
                        value={filtros.diaSemana ?? ''}
                        onChange={(event) =>
                            handleCambiarDia(event.target.value)
                        }
                    >
                        <option value="">Todos los días</option>
                        {ORDEN_DIAS.map((dia) => (
                            <option key={dia} value={dia}>
                                {dia}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        disabled={agendas.length === 0}
                        onClick={() =>
                            exportarCsv('agendas', agendas, [
                                { titulo: 'ID', valor: (a) => a.id },
                                {
                                    titulo: 'Profesional',
                                    valor: (a) =>
                                        `${a.profesional.apellido}, ${a.profesional.nombre}`,
                                },
                                {
                                    titulo: 'Matrícula',
                                    valor: (a) => a.profesional.matricula,
                                },
                                {
                                    titulo: 'Especialidad',
                                    valor: (a) => a.profesional.especialidad,
                                },
                                { titulo: 'Día', valor: (a) => a.diaSemana },
                                {
                                    titulo: 'Hora inicio',
                                    valor: (a) => a.horaInicio.slice(0, 5),
                                },
                                {
                                    titulo: 'Hora fin',
                                    valor: (a) => a.horaFin.slice(0, 5),
                                },
                                {
                                    titulo: 'Duración (min)',
                                    valor: (a) => a.duracionTurno,
                                },
                                {
                                    titulo: 'Estado',
                                    valor: (a) =>
                                        a.activo ? 'Activa' : 'Inactiva',
                                },
                            ])
                        }
                    >
                        Exportar CSV
                    </button>
                    {buscando && <span aria-live="polite"> Buscando...</span>}
                </div>
            )}

            {cargando ? (
                <p>Cargando agendas...</p>
            ) : agendas.length === 0 ? (
                !error &&
                (terminoCargado ? (
                    <p>No se encontraron agendas para «{terminoCargado}».</p>
                ) : hayFiltros ? (
                    <p>No hay agendas con esos filtros.</p>
                ) : (
                    <p>No hay agendas registradas.</p>
                ))
            ) : (
                <>
                    <ul
                        className="tarjetas"
                        aria-label="Agendas por profesional"
                    >
                        {gruposPaginados.map((grupo) => (
                            <li key={grupo.profesional.id} className="tarjeta">
                                <h2>
                                    {grupo.profesional.apellido},{' '}
                                    {grupo.profesional.nombre} -{' '}
                                    {grupo.profesional.especialidad}
                                </h2>
                                <p>Matrícula: {grupo.profesional.matricula}</p>

                                <ul className="agendas-profesional">
                                    {grupo.agendas.map((agenda) => (
                                        <li key={agenda.id}>
                                            <p>
                                                <strong>
                                                    {agenda.diaSemana}
                                                </strong>{' '}
                                                ·{' '}
                                                {agenda.horaInicio.slice(0, 5)}{' '}
                                                - {agenda.horaFin.slice(0, 5)} ·{' '}
                                                {agenda.duracionTurno} min
                                            </p>
                                            <p>
                                                <span
                                                    className={
                                                        agenda.activo
                                                            ? 'estado-disponible'
                                                            : 'estado-vencido'
                                                    }
                                                >
                                                    {agenda.activo
                                                        ? 'Activa'
                                                        : 'Inactiva'}
                                                </span>
                                            </p>
                                            <div className="acciones">
                                                {esPaciente ? (
                                                    agenda.activo ? (
                                                        <Link
                                                            to={`/turnos/nuevo?profesionalId=${agenda.profesionalId}&agendaId=${agenda.id}`}
                                                        >
                                                            Pedir turno
                                                        </Link>
                                                    ) : null
                                                ) : (
                                                    <Link
                                                        to={`/agendas/${agenda.id}`}
                                                    >
                                                        Ver
                                                    </Link>
                                                )}
                                                {esAdmin && agenda.activo && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            manejarDesactivar(
                                                                agenda.id,
                                                            )
                                                        }
                                                        disabled={
                                                            desactivando ===
                                                            agenda.id
                                                        }
                                                    >
                                                        {desactivando ===
                                                        agenda.id
                                                            ? 'Desactivando...'
                                                            : 'Desactivar'}
                                                    </button>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>

                    <p>
                        Página {paginaSegura} de {totalPaginas}
                    </p>
                    <button
                        type="button"
                        onClick={() =>
                            setPaginaActual((pagina) => Math.max(1, pagina - 1))
                        }
                        disabled={paginaSegura <= 1}
                    >
                        Anterior
                    </button>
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
                </>
            )}
        </main>
    )
}
