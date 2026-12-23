import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerUsuarioGuardado } from '../../services/authService'
import {
    eliminarAsignacionEspacio,
    listarAsignacionesEspacio,
} from '../../services/asignacionEspacioService'
import type { AsignacionEspacio } from '../../types/asignacionEspacio'
import type { DiaSemana } from '../../types/agenda'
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

const ETIQUETAS_DIA: Record<DiaSemana, string> = {
    LUNES: 'Lunes',
    MARTES: 'Martes',
    MIERCOLES: 'Miércoles',
    JUEVES: 'Jueves',
    VIERNES: 'Viernes',
    SABADO: 'Sábado',
    DOMINGO: 'Domingo',
}

interface GrupoEspacio {
    espacio: AsignacionEspacio['espacio']
    asignaciones: AsignacionEspacio[]
}

function nombreProfesional(asignacion: AsignacionEspacio) {
    return `${asignacion.profesional.apellido}, ${asignacion.profesional.nombre}`
}

function descripcionHorario(asignacion: AsignacionEspacio) {
    const horario = `${asignacion.horaInicio.slice(0, 5)} - ${asignacion.horaFin.slice(0, 5)}`
    if (asignacion.tipo === 'FIJA' && asignacion.diaSemana) {
        return `${ETIQUETAS_DIA[asignacion.diaSemana]} ${horario}`
    }
    if (asignacion.fecha) {
        return `${asignacion.fecha} ${horario}`
    }
    return horario
}

export function AsignacionesEspacioPage() {
    const [asignaciones, setAsignaciones] = useState<AsignacionEspacio[]>([])
    const [busqueda, setBusqueda] = useState('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    const [paginaActual, setPaginaActual] = useState(1)
    const [error, setError] = useState('')
    const [eliminandoId, setEliminandoId] = useState<number | null>(null)

    const rol = obtenerUsuarioGuardado()?.rol
    const esAdmin = rol === 'ADMIN'

    function puedeModificar(asignacion: AsignacionEspacio) {
        return (
            esAdmin ||
            (rol === 'PROFESIONAL' && asignacion.tipo === 'ESPECIFICA')
        )
    }
    // La búsqueda la resuelve el backend, recién cuando el usuario deja de tipear.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        let vigente = true

        async function cargar() {
            try {
                const datos = await listarAsignacionesEspacio({
                    busqueda: terminoDebounced || undefined,
                })
                if (vigente) {
                    setAsignaciones(datos)
                    setError('')
                }
            } catch (err) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            err,
                            'No se pudieron cargar las asignaciones.',
                        ),
                    )
                }
            } finally {
                if (vigente) {
                    setTerminoCargado(terminoDebounced)
                }
            }
        }

        cargar()

        return () => {
            vigente = false
        }
    }, [terminoDebounced])

    const cargandoInicial = terminoCargado === null
    const buscando = !cargandoInicial && busqueda.trim() !== terminoCargado

    const grupos = useMemo(() => {
        const mapa = new Map<number, GrupoEspacio>()

        for (const asignacion of asignaciones) {
            const grupo = mapa.get(asignacion.espacioId)
            if (grupo) {
                grupo.asignaciones.push(asignacion)
            } else {
                mapa.set(asignacion.espacioId, {
                    espacio: asignacion.espacio,
                    asignaciones: [asignacion],
                })
            }
        }

        return Array.from(mapa.values())
            .map((grupo) => ({
                ...grupo,
                asignaciones: [...grupo.asignaciones].sort((a, b) => {
                    if (a.tipo !== b.tipo) return a.tipo === 'FIJA' ? -1 : 1
                    if (a.tipo === 'FIJA' && b.tipo === 'FIJA') {
                        const porDia =
                            ORDEN_DIAS.indexOf(a.diaSemana as DiaSemana) -
                            ORDEN_DIAS.indexOf(b.diaSemana as DiaSemana)
                        return porDia !== 0
                            ? porDia
                            : a.horaInicio.localeCompare(b.horaInicio)
                    }
                    const porFecha = (a.fecha ?? '').localeCompare(
                        b.fecha ?? '',
                    )
                    return porFecha !== 0
                        ? porFecha
                        : a.horaInicio.localeCompare(b.horaInicio)
                }),
            }))
            .sort((a, b) => a.espacio.nombre.localeCompare(b.espacio.nombre))
    }, [asignaciones])

    const totalPaginas = Math.max(
        1,
        Math.ceil(grupos.length / ELEMENTOS_POR_PAGINA),
    )
    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const gruposPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        return grupos.slice(inicio, inicio + ELEMENTOS_POR_PAGINA)
    }, [grupos, paginaSegura])

    async function handleEliminar(id: number) {
        if (!window.confirm('¿Eliminar la asignación?')) return

        setEliminandoId(id)
        setError('')

        try {
            await eliminarAsignacionEspacio(id)
            setAsignaciones((prev) => prev.filter((a) => a.id !== id))
        } catch (err) {
            setError(
                obtenerMensajeError(err, 'No se pudo eliminar la asignación.'),
            )
        } finally {
            setEliminandoId(null)
        }
    }

    if (cargandoInicial) return <p>Cargando asignaciones...</p>

    return (
        <main>
            <h1>Asignaciones de espacio</h1>

            <p>
                <Link to="/asignaciones-espacio/nuevo">Nueva asignación</Link>
            </p>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {!cargandoInicial && (
                <div className="barra-busqueda">
                    <input
                        type="search"
                        placeholder="Buscar por profesional, espacio, tipo o horario..."
                        value={busqueda}
                        maxLength={LARGO_MAXIMO_BUSQUEDA}
                        onChange={(event) => {
                            setBusqueda(event.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar asignaciones"
                    />
                    <button
                        type="button"
                        disabled={asignaciones.length === 0}
                        onClick={() =>
                            exportarCsv('asignaciones-espacio', asignaciones, [
                                { titulo: 'ID', valor: (a) => a.id },
                                {
                                    titulo: 'Espacio',
                                    valor: (a) => a.espacio.nombre,
                                },
                                {
                                    titulo: 'Profesional',
                                    valor: nombreProfesional,
                                },
                                {
                                    titulo: 'Tipo',
                                    valor: (a) =>
                                        a.tipo === 'FIJA'
                                            ? 'Fija'
                                            : 'Espec��fica',
                                },
                                {
                                    titulo: 'Horario',
                                    valor: descripcionHorario,
                                },
                            ])
                        }
                    >
                        Exportar CSV
                    </button>
                    {buscando && <span aria-live="polite"> Buscando...</span>}
                </div>
            )}

            {asignaciones.length === 0 ? (
                !error &&
                (terminoCargado ? (
                    <p>
                        No se encontraron asignaciones para “{terminoCargado}”.
                    </p>
                ) : (
                    <p>No hay asignaciones registradas.</p>
                ))
            ) : (
                <>
                    {gruposPaginados.map((grupo) => (
                        <section key={grupo.espacio.id}>
                            <h2>{grupo.espacio.nombre}</h2>

                            <table className="tabla-tarjetas">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Profesional</th>
                                        <th>Tipo</th>
                                        <th>Horario</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {grupo.asignaciones.map((asignacion) => (
                                        <tr key={asignacion.id}>
                                            <td data-etiqueta="ID">
                                                {asignacion.id}
                                            </td>
                                            <td data-etiqueta="Profesional">
                                                {nombreProfesional(asignacion)}
                                            </td>
                                            <td data-etiqueta="Tipo">
                                                {asignacion.tipo === 'FIJA'
                                                    ? 'Fija'
                                                    : 'Específica'}
                                            </td>
                                            <td data-etiqueta="Horario">
                                                {descripcionHorario(asignacion)}
                                            </td>
                                            <td>
                                                <div className="acciones">
                                                    <Link
                                                        to={`/asignaciones-espacio/${asignacion.id}`}
                                                    >
                                                        Ver
                                                    </Link>
                                                    {puedeModificar(
                                                        asignacion,
                                                    ) && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleEliminar(
                                                                    asignacion.id,
                                                                )
                                                            }
                                                            disabled={
                                                                eliminandoId ===
                                                                asignacion.id
                                                            }
                                                        >
                                                            {eliminandoId ===
                                                            asignacion.id
                                                                ? 'Eliminando...'
                                                                : 'Eliminar'}
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </section>
                    ))}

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
