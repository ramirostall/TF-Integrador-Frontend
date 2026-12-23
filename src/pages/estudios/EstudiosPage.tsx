import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { obtenerUsuarioGuardado } from '../../services/authService'
import {
    listarEstudios,
    listarEstudiosPaciente,
} from '../../services/estudioService'
import {
    obtenerMiPerfil,
    obtenerPacientePorId,
} from '../../services/pacienteService'
import type { Estudio } from '../../types/estudio'
import { obtenerMensajeError } from '../../utils/errores'
import { type ColumnaCsv, exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'

const ELEMENTOS_POR_PAGINA = 10

export function EstudiosPage() {
    const [estudios, setEstudios] = useState<Estudio[]>([])
    const [error, setError] = useState('')
    const [busqueda, setBusqueda] = useState('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    const [paginaActual, setPaginaActual] = useState(1)
    const [pacienteDelFiltro, setPacienteDelFiltro] = useState<{
        id: number
        nombre: string
    } | null>(null)
    // Id del perfil del PACIENTE logueado: se pide una sola vez, no en cada búsqueda.
    const miPacienteId = useRef<number | null>(null)

    const [searchParams, setSearchParams] = useSearchParams()

    const usuario = obtenerUsuarioGuardado()
    const rol = usuario?.rol

    const pacienteIdParam = searchParams.get('pacienteId')
    const pacienteIdFiltro =
        pacienteIdParam && !Number.isNaN(Number(pacienteIdParam))
            ? Number(pacienteIdParam)
            : null

    const esAdmin = rol === 'ADMIN'
    const esProfesional = rol === 'PROFESIONAL'
    const esPaciente = rol === 'PACIENTE'

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de tipear.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        if (!rol) return

        let vigente = true

        async function cargarEstudios() {
            const termino = terminoDebounced || undefined

            try {
                let datos: Estudio[]

                if (rol === 'PACIENTE') {
                    miPacienteId.current ??= (await obtenerMiPerfil()).id
                    datos = await listarEstudiosPaciente(
                        miPacienteId.current,
                        termino,
                    )
                } else if (pacienteIdFiltro) {
                    datos = await listarEstudiosPaciente(
                        pacienteIdFiltro,
                        termino,
                    )
                } else {
                    datos = await listarEstudios(termino)
                }

                if (vigente) {
                    setEstudios(datos)
                    setError('')
                }
            } catch (error) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            error,
                            'No se pudieron cargar los estudios.',
                        ),
                    )
                }
            } finally {
                if (vigente) setTerminoCargado(terminoDebounced)
            }
        }

        cargarEstudios()

        return () => {
            vigente = false
        }
    }, [rol, pacienteIdFiltro, terminoDebounced])

    // El listado por paciente no trae su nombre: el ADMIN lo pide aparte.
    useEffect(() => {
        if (!esAdmin || !pacienteIdFiltro) return

        let vigente = true

        obtenerPacientePorId(pacienteIdFiltro)
            .then((paciente) => {
                if (vigente) {
                    setPacienteDelFiltro({
                        id: paciente.id,
                        nombre: `${paciente.apellido}, ${paciente.nombre}`,
                    })
                }
            })
            .catch(() => {
                // Sin nombre se muestra el id; el error del listado ya se informa.
            })

        return () => {
            vigente = false
        }
    }, [esAdmin, pacienteIdFiltro])

    // Se descarta el nombre de un filtro anterior hasta que llegue el nuevo.
    const nombrePacienteFiltro =
        pacienteDelFiltro && pacienteDelFiltro.id === pacienteIdFiltro
            ? pacienteDelFiltro.nombre
            : null

    const cargando = terminoCargado === null
    const buscando = !cargando && busqueda.trim() !== terminoCargado

    const totalPaginas = Math.max(
        1,
        Math.ceil(estudios.length / ELEMENTOS_POR_PAGINA),
    )

    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const estudiosPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        const fin = inicio + ELEMENTOS_POR_PAGINA

        return estudios.slice(inicio, fin)
    }, [estudios, paginaSegura])

    function nombrePaciente(estudio: Estudio): string {
        if (estudio.paciente) {
            return `${estudio.paciente.apellido}, ${estudio.paciente.nombre}`
        }

        // El listado por paciente no incluye el paciente: se usa el del filtro.
        if (estudio.pacienteId === pacienteIdFiltro && nombrePacienteFiltro) {
            return nombrePacienteFiltro
        }

        return `#${estudio.pacienteId}`
    }

    function handleExportar() {
        const columnas: ColumnaCsv<Estudio>[] = [
            { titulo: 'ID', valor: (e) => e.id },
            ...(!esPaciente
                ? [
                      {
                          titulo: 'Paciente',
                          valor: (e: Estudio) => nombrePaciente(e),
                      },
                  ]
                : []),
            { titulo: 'Tipo', valor: (e) => e.tipo },
            { titulo: 'Fecha', valor: (e) => e.fecha },
            { titulo: 'Descripción', valor: (e) => e.descripcion },
            { titulo: 'Archivo', valor: (e) => (e.archivoURL ? 'Sí' : 'No') },
        ]
        exportarCsv('estudios', estudios, columnas)
    }

    return (
        <main>
            <h1>Estudios</h1>

            {(esAdmin || esPaciente) && (
                <p>
                    <Link to="/estudios/nuevo">Crear estudio</Link>
                </p>
            )}

            {(esAdmin || esProfesional || esPaciente) && (
                <p>
                    <Link to="/autorizaciones">Gestionar autorizaciones</Link>
                </p>
            )}

            {esAdmin && pacienteIdFiltro && (
                <p>
                    Mostrando estudios del paciente{' '}
                    {nombrePacienteFiltro ?? `#${pacienteIdFiltro}`}.{' '}
                    <button type="button" onClick={() => setSearchParams({})}>
                        Quitar filtro
                    </button>
                </p>
            )}

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {!cargando && (
                <div className="barra-busqueda">
                    <input
                        type="search"
                        placeholder={
                            esPaciente
                                ? 'Buscar por tipo, fecha o descripción...'
                                : 'Buscar por ID, paciente, tipo, fecha o descripción...'
                        }
                        value={busqueda}
                        onChange={(event) => {
                            setBusqueda(event.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar estudios"
                    />
                    <button
                        type="button"
                        onClick={handleExportar}
                        disabled={estudios.length === 0}
                    >
                        Exportar CSV
                    </button>
                    {buscando && <span aria-live="polite"> Buscando...</span>}
                </div>
            )}

            {cargando ? (
                <p>Cargando estudios...</p>
            ) : estudios.length === 0 ? (
                terminoCargado ? (
                    <p>No se encontraron estudios para «{terminoCargado}».</p>
                ) : (
                    <p>No hay estudios registrados.</p>
                )
            ) : (
                <>
                    <table className="tabla-tarjetas">
                        <thead>
                            <tr>
                                <th>ID</th>
                                {!esPaciente && <th>Paciente</th>}
                                <th>Tipo</th>
                                <th>Fecha</th>
                                <th>Descripción</th>
                                <th>Archivo</th>
                                {esPaciente && <th>Autorizaciones</th>}
                                {(esAdmin || esProfesional || esPaciente) && (
                                    <th>Acciones</th>
                                )}
                            </tr>
                        </thead>

                        <tbody>
                            {estudiosPaginados.map((estudio) => (
                                <tr key={estudio.id}>
                                    <td data-etiqueta="ID">{estudio.id}</td>

                                    {!esPaciente && (
                                        <td data-etiqueta="Paciente">
                                            {nombrePaciente(estudio)}
                                        </td>
                                    )}

                                    <td data-etiqueta="Tipo">{estudio.tipo}</td>
                                    <td data-etiqueta="Fecha">
                                        {estudio.fecha}
                                    </td>
                                    <td data-etiqueta="Descripción">
                                        {estudio.descripcion}
                                    </td>
                                    <td data-etiqueta="Archivo">
                                        {estudio.archivoURL ? 'Sí' : 'No'}
                                    </td>

                                    {esPaciente && (
                                        <td data-etiqueta="Autorizaciones">
                                            {estudio.autorizaciones?.length ??
                                                0}
                                        </td>
                                    )}

                                    {(esAdmin ||
                                        esProfesional ||
                                        esPaciente) && (
                                        <td>
                                            <div className="acciones">
                                                <Link
                                                    to={`/estudios/${estudio.id}`}
                                                >
                                                    Ver
                                                </Link>
                                            </div>
                                        </td>
                                    )}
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
                                estudios.length,
                            )}{' '}
                            de {estudios.length} resultados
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
