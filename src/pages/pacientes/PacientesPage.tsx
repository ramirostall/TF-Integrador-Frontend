import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarPacientes } from '../../services/pacienteService'
import type { Paciente } from '../../types/paciente'
import { obtenerMensajeError } from '../../utils/errores'
import { exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'

const ELEMENTOS_POR_PAGINA = 10

export function PacientesPage() {
    const [pacientes, setPacientes] = useState<Paciente[]>([])
    const [error, setError] = useState('')
    const [busqueda, setBusqueda] = useState('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    const [paginaActual, setPaginaActual] = useState(1)

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de tipear.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        let vigente = true

        async function cargarPacientes() {
            try {
                const datos = await listarPacientes(
                    terminoDebounced || undefined,
                )
                if (vigente) {
                    setPacientes(datos)
                    setError('')
                }
            } catch (error) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            error,
                            'No se pudieron cargar los pacientes.',
                        ),
                    )
                }
            } finally {
                if (vigente) setTerminoCargado(terminoDebounced)
            }
        }

        cargarPacientes()

        return () => {
            vigente = false
        }
    }, [terminoDebounced])

    const cargando = terminoCargado === null
    const buscando = !cargando && busqueda.trim() !== terminoCargado

    const totalPaginas = Math.max(
        1,
        Math.ceil(pacientes.length / ELEMENTOS_POR_PAGINA),
    )

    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const pacientesPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        const fin = inicio + ELEMENTOS_POR_PAGINA

        return pacientes.slice(inicio, fin)
    }, [pacientes, paginaSegura])

    return (
        <main>
            <h1>Pacientes</h1>

            <p>
                <Link to="/pacientes/nuevo">Crear paciente</Link>
            </p>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {!cargando && (
                <div className="barra-busqueda">
                    <input
                        type="search"
                        placeholder="Buscar por nombre, apellido, DNI, email o teléfono..."
                        value={busqueda}
                        onChange={(e) => {
                            setBusqueda(e.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar pacientes"
                    />
                    <button
                        type="button"
                        disabled={pacientes.length === 0}
                        onClick={() =>
                            exportarCsv('pacientes', pacientes, [
                                { titulo: 'ID', valor: (p) => p.id },
                                { titulo: 'Nombre', valor: (p) => p.nombre },
                                {
                                    titulo: 'Apellido',
                                    valor: (p) => p.apellido,
                                },
                                { titulo: 'DNI', valor: (p) => p.dni },
                                {
                                    titulo: 'Email',
                                    valor: (p) => p.usuario?.email,
                                },
                                {
                                    titulo: 'Teléfono',
                                    valor: (p) => p.telefono,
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
                <p>Cargando pacientes...</p>
            ) : pacientes.length === 0 ? (
                terminoCargado ? (
                    <p>No se encontraron pacientes para «{terminoCargado}».</p>
                ) : (
                    <p>No hay pacientes registrados.</p>
                )
            ) : (
                <>
                    <table className="tabla-tarjetas">
                        <thead>
                            <tr>
                                <th>Nombre</th>
                                <th>Apellido</th>
                                <th>DNI</th>
                                <th>Email</th>
                                <th>Teléfono</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>
                            {pacientesPaginados.map((paciente) => (
                                <tr key={paciente.id}>
                                    <td data-etiqueta="Nombre">
                                        {paciente.nombre}
                                    </td>
                                    <td data-etiqueta="Apellido">
                                        {paciente.apellido}
                                    </td>
                                    <td data-etiqueta="DNI">{paciente.dni}</td>
                                    <td data-etiqueta="Email">
                                        {paciente.usuario?.email ?? '-'}
                                    </td>
                                    <td data-etiqueta="Teléfono">
                                        {paciente.telefono}
                                    </td>
                                    <td>
                                        <div className="acciones">
                                            <Link
                                                to={`/pacientes/${paciente.id}`}
                                            >
                                                Ver
                                            </Link>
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
                                pacientes.length,
                            )}{' '}
                            de {pacientes.length} resultados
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
