import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerUsuarioGuardado } from '../../services/authService'
import {
    listarAutorizaciones,
    revocarAutorizacion,
} from '../../services/autorizacionEstudioService'
import type { AutorizacionEstudio } from '../../types/estudio'
import { obtenerMensajeError } from '../../utils/errores'
import { type ColumnaCsv, exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'

const ELEMENTOS_POR_PAGINA = 10

// El backend incluye el estudio en cada autorización del listado.
function tipoEstudio(autorizacion: AutorizacionEstudio): string {
    return autorizacion.estudio?.tipo ?? `#${autorizacion.estudioId}`
}

export function AutorizacionesPage() {
    const [autorizaciones, setAutorizaciones] = useState<AutorizacionEstudio[]>(
        [],
    )
    const [error, setError] = useState('')
    const [busqueda, setBusqueda] = useState('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    const [paginaActual, setPaginaActual] = useState(1)
    const [revocando, setRevocando] = useState<number | null>(null)

    const usuario = obtenerUsuarioGuardado()
    const rol = usuario?.rol

    const esAdmin = rol === 'ADMIN'
    const esProfesional = rol === 'PROFESIONAL'
    const esPaciente = rol === 'PACIENTE'

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de
    // tipear. Para PACIENTE el backend ya limita a sus propios estudios.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        if (!rol) return

        let vigente = true

        async function cargar() {
            try {
                const datos = await listarAutorizaciones(
                    terminoDebounced || undefined,
                )
                if (vigente) {
                    setAutorizaciones(datos)
                    setError('')
                }
            } catch (err) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            err,
                            'No se pudieron cargar las autorizaciones.',
                        ),
                    )
                }
            } finally {
                if (vigente) setTerminoCargado(terminoDebounced)
            }
        }

        cargar()

        return () => {
            vigente = false
        }
    }, [rol, terminoDebounced])

    const cargando = terminoCargado === null
    const buscando = !cargando && busqueda.trim() !== terminoCargado

    const totalPaginas = Math.max(
        1,
        Math.ceil(autorizaciones.length / ELEMENTOS_POR_PAGINA),
    )
    const paginaSegura = Math.min(paginaActual, totalPaginas)
    const autorizacionesPaginadas = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        return autorizaciones.slice(inicio, inicio + ELEMENTOS_POR_PAGINA)
    }, [autorizaciones, paginaSegura])

    const manejarRevocar = async (id: number) => {
        if (!window.confirm('¿Estás seguro de revocar esta autorización?'))
            return
        setRevocando(id)
        try {
            await revocarAutorizacion(id)
            setAutorizaciones((prev) =>
                prev.map((a) =>
                    a.id === id ? { ...a, estado: 'VENCIDO' } : a,
                ),
            )
        } catch (err) {
            setError(
                obtenerMensajeError(err, 'No se pudo revocar la autorización.'),
            )
        } finally {
            setRevocando(null)
        }
    }

    function handleExportar() {
        const columnas: ColumnaCsv<AutorizacionEstudio>[] = [
            { titulo: 'ID', valor: (a) => a.id },
            { titulo: 'Estudio', valor: tipoEstudio },
            ...(!esPaciente
                ? [
                      {
                          titulo: 'Profesional',
                          valor: (a: AutorizacionEstudio) =>
                              a.profesional
                                  ? `${a.profesional.nombre} ${a.profesional.apellido}`
                                  : `#${a.profesionalId}`,
                      },
                  ]
                : []),
            { titulo: 'Fecha autorización', valor: (a) => a.fechaAutorizacion },
            { titulo: 'Fecha vencimiento', valor: (a) => a.fechaVencimiento },
            { titulo: 'Estado', valor: (a) => a.estado },
        ]
        exportarCsv('autorizaciones', autorizaciones, columnas)
    }

    // Solo en la primera carga: al buscar, el input sigue montado y con foco.
    if (cargando) return <p>Cargando autorizaciones...</p>

    return (
        <main>
            <h1>Autorizaciones de Estudio</h1>

            {(esAdmin || esProfesional || esPaciente) && (
                <p>
                    <Link to="/autorizaciones/nuevo">Nueva autorización</Link>
                </p>
            )}

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            <div className="barra-busqueda">
                <input
                    type="search"
                    placeholder={
                        esPaciente
                            ? 'Buscar por ID, estudio, estado o fecha...'
                            : 'Buscar por ID, estudio, profesional, estado o fecha...'
                    }
                    value={busqueda}
                    onChange={(e) => {
                        setBusqueda(e.target.value)
                        setPaginaActual(1)
                    }}
                    aria-label="Buscar autorizaciones"
                />
                <button
                    type="button"
                    onClick={handleExportar}
                    disabled={autorizaciones.length === 0}
                >
                    Exportar CSV
                </button>
                {buscando && <span aria-live="polite"> Buscando...</span>}
            </div>

            {autorizaciones.length === 0 ? (
                terminoCargado ? (
                    <p>
                        {`No se encontraron autorizaciones para «${terminoCargado}».`}
                    </p>
                ) : (
                    <p>No hay autorizaciones registradas.</p>
                )
            ) : (
                <>
                    <table className="tabla-tarjetas">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Estudio</th>
                                {!esPaciente && <th>Profesional</th>}
                                <th>Fecha Autorización</th>
                                <th>Fecha Vencimiento</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {autorizacionesPaginadas.map((a) => (
                                <tr key={a.id}>
                                    <td data-etiqueta="ID">{a.id}</td>
                                    <td data-etiqueta="Estudio">
                                        {tipoEstudio(a)}
                                    </td>
                                    {!esPaciente && (
                                        <td data-etiqueta="Profesional">
                                            {a.profesional ? (
                                                <>
                                                    {a.profesional.nombre}{' '}
                                                    {a.profesional.apellido}
                                                    <br />
                                                    <small>
                                                        {
                                                            a.profesional
                                                                .especialidad
                                                        }
                                                    </small>
                                                </>
                                            ) : (
                                                `#${a.profesionalId}`
                                            )}
                                        </td>
                                    )}
                                    <td data-etiqueta="Fecha Autorización">
                                        {a.fechaAutorizacion}
                                    </td>
                                    <td data-etiqueta="Fecha Vencimiento">
                                        {a.fechaVencimiento}
                                    </td>
                                    <td data-etiqueta="Estado">
                                        <span
                                            className={
                                                a.estado === 'DISPONIBLE'
                                                    ? 'estado-disponible'
                                                    : 'estado-vencido'
                                            }
                                        >
                                            {a.estado}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="acciones">
                                            <Link
                                                to={`/autorizaciones/${a.id}`}
                                            >
                                                Ver
                                            </Link>
                                            {(esAdmin ||
                                                esProfesional ||
                                                esPaciente) &&
                                                a.estado === 'DISPONIBLE' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            manejarRevocar(a.id)
                                                        }
                                                        disabled={
                                                            revocando === a.id
                                                        }
                                                    >
                                                        {revocando === a.id
                                                            ? 'Revocando...'
                                                            : 'Revocar'}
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
                                autorizaciones.length,
                            )}{' '}
                            de {autorizaciones.length} resultados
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
                                    setPaginaActual((p) => Math.max(1, p - 1))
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
                                    setPaginaActual((p) =>
                                        Math.min(totalPaginas, p + 1),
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
