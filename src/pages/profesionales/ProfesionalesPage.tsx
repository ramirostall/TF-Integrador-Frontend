import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerUsuarioGuardado } from '../../services/authService'
import { listarProfesionales } from '../../services/profesionalService'
import type { Profesional } from '../../types/profesional'
import { obtenerMensajeError } from '../../utils/errores'
import { exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'

const ELEMENTOS_POR_PAGINA = 12
// El backend responde 400 si la búsqueda supera este largo.
const LARGO_MAXIMO_BUSQUEDA = 100

export function ProfesionalesPage() {
    const esAdmin = obtenerUsuarioGuardado()?.rol === 'ADMIN'

    const [profesionales, setProfesionales] = useState<Profesional[]>([])
    const [error, setError] = useState('')
    const [busqueda, setBusqueda] = useState('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    const [paginaActual, setPaginaActual] = useState(1)

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de tipear.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        let vigente = true

        async function cargarProfesionales() {
            try {
                const datos = await listarProfesionales(
                    terminoDebounced || undefined,
                )
                if (vigente) {
                    setProfesionales(datos)
                    setError('')
                }
            } catch (error) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            error,
                            'No se pudieron cargar los profesionales.',
                        ),
                    )
                }
            } finally {
                if (vigente) setTerminoCargado(terminoDebounced)
            }
        }

        cargarProfesionales()

        return () => {
            vigente = false
        }
    }, [terminoDebounced])

    const cargando = terminoCargado === null
    const buscando = !cargando && busqueda.trim() !== terminoCargado

    const totalPaginas = Math.max(
        1,
        Math.ceil(profesionales.length / ELEMENTOS_POR_PAGINA),
    )

    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const profesionalesPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        return profesionales.slice(inicio, inicio + ELEMENTOS_POR_PAGINA)
    }, [profesionales, paginaSegura])

    return (
        <main>
            <h1>Profesionales</h1>

            {esAdmin && (
                <p>
                    <Link to="/profesionales/nuevo">Crear profesional</Link>
                </p>
            )}

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {!cargando && (
                <div style={{ marginTop: '16px', marginBottom: '12px' }}>
                    <input
                        type="search"
                        placeholder={
                            esAdmin
                                ? 'Buscar por nombre, especialidad, DNI, teléfono o matrícula...'
                                : 'Buscar por nombre, apellido o especialidad...'
                        }
                        value={busqueda}
                        maxLength={LARGO_MAXIMO_BUSQUEDA}
                        onChange={(e) => {
                            setBusqueda(e.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar profesionales"
                        style={{ maxWidth: '400px' }}
                    />
                    <button
                        type="button"
                        disabled={profesionales.length === 0}
                        onClick={() =>
                            exportarCsv('profesionales', profesionales, [
                                { titulo: 'ID', valor: (p) => p.id },
                                {
                                    titulo: 'Nombre',
                                    valor: (p) => p.nombre,
                                },
                                {
                                    titulo: 'Apellido',
                                    valor: (p) => p.apellido,
                                },
                                {
                                    titulo: 'Especialidad',
                                    valor: (p) => p.especialidad,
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
                <p>Cargando profesionales...</p>
            ) : profesionales.length === 0 ? (
                !error &&
                (terminoCargado ? (
                    <p>
                        No se encontraron profesionales para «{terminoCargado}».
                    </p>
                ) : (
                    <p>No hay profesionales registrados.</p>
                ))
            ) : (
                <>
                    <ul className="tarjetas">
                        {profesionalesPaginados.map((profesional) => (
                            <li key={profesional.id} className="tarjeta">
                                <h2>
                                    {profesional.nombre} {profesional.apellido}
                                </h2>
                                <p>{profesional.especialidad}</p>
                                <Link to={`/profesionales/${profesional.id}`}>
                                    Ver detalle
                                </Link>
                            </li>
                        ))}
                    </ul>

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
                                profesionales.length,
                            )}{' '}
                            de {profesionales.length} resultados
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
