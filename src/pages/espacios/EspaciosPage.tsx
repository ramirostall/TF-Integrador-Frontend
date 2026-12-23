import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    desactivarEspacio,
    eliminarEspacio,
    listarEspacios,
    reactivarEspacio,
} from '../../services/espacioService'
import { obtenerUsuarioGuardado } from '../../services/authService'
import type {
    Espacio,
    FiltrosEspacio,
    TipoEspacio,
    UbicacionEspacio,
} from '../../types/espacio'
import { obtenerMensajeError } from '../../utils/errores'
import { exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'
import { MapaEspacios } from '../../components/espacios/MapaEspacios'

const ELEMENTOS_POR_PAGINA = 10
const LARGO_MAXIMO_BUSQUEDA = 100

const TIPOS: TipoEspacio[] = ['GIMNASIO', 'CONSULTORIO']
const UBICACIONES: UbicacionEspacio[] = ['ADELANTE', 'ATRAS']

const ETIQUETAS_TIPO: Record<TipoEspacio, string> = {
    GIMNASIO: 'Gimnasio',
    CONSULTORIO: 'Consultorio',
}

const ETIQUETAS_UBICACION: Record<UbicacionEspacio, string> = {
    ADELANTE: 'Adelante',
    ATRAS: 'Atrás',
}

export function EspaciosPage() {
    const [espacios, setEspacios] = useState<Espacio[]>([])
    const [busqueda, setBusqueda] = useState('')
    const [filtros, setFiltros] = useState<FiltrosEspacio>({})
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    // true mientras se recarga por un cambio en los selects de filtros.
    const [recargando, setRecargando] = useState(false)
    const [paginaActual, setPaginaActual] = useState(1)
    const [error, setError] = useState('')
    const [accionId, setAccionId] = useState<number | null>(null)

    const esAdmin = obtenerUsuarioGuardado()?.rol === 'ADMIN'

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de
    // tipear. Los selects de filtros no pasan por el debounce.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        let vigente = true

        async function cargarEspacios() {
            try {
                const datos = await listarEspacios({
                    ...filtros,
                    busqueda: terminoDebounced || undefined,
                })
                if (vigente) {
                    setEspacios(datos)
                    setError('')
                }
            } catch (err) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            err,
                            'No se pudieron cargar los espacios.',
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

        cargarEspacios()

        return () => {
            vigente = false
        }
    }, [filtros, terminoDebounced])

    const cargandoInicial = terminoCargado === null
    const cargando = cargandoInicial || recargando
    const buscando = !cargandoInicial && busqueda.trim() !== terminoCargado

    const totalPaginas = Math.max(
        1,
        Math.ceil(espacios.length / ELEMENTOS_POR_PAGINA),
    )
    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const espaciosPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        return espacios.slice(inicio, inicio + ELEMENTOS_POR_PAGINA)
    }, [espacios, paginaSegura])

    function handleCambiarFiltro(campo: 'tipo' | 'ubicacion', valor: string) {
        setPaginaActual(1)
        setRecargando(true)
        setError('')
        setFiltros((actual) => {
            const siguiente = { ...actual }
            if (valor === '') {
                delete siguiente[campo]
            } else if (campo === 'tipo') {
                siguiente.tipo = valor as TipoEspacio
            } else {
                siguiente.ubicacion = valor as UbicacionEspacio
            }
            return siguiente
        })
    }

    const hayFiltros = Object.keys(filtros).length > 0

    async function ejecutarAccion(
        id: number,
        accion: 'desactivar' | 'reactivar' | 'eliminar',
    ) {
        const mensajes = {
            desactivar: '¿Desactivar el espacio?',
            eliminar: '¿Eliminar el espacio? Esta acción no se puede deshacer.',
        }
        if (accion !== 'reactivar' && !window.confirm(mensajes[accion])) {
            return
        }

        setAccionId(id)
        setError('')

        try {
            if (accion === 'desactivar') {
                const actualizado = await desactivarEspacio(id)
                setEspacios((prev) =>
                    prev.map((espacio) =>
                        espacio.id === id ? actualizado : espacio,
                    ),
                )
            } else if (accion === 'reactivar') {
                const actualizado = await reactivarEspacio(id)
                setEspacios((prev) =>
                    prev.map((espacio) =>
                        espacio.id === id ? actualizado : espacio,
                    ),
                )
            } else {
                await eliminarEspacio(id)
                setEspacios((prev) =>
                    prev.filter((espacio) => espacio.id !== id),
                )
            }
        } catch (err) {
            setError(obtenerMensajeError(err, 'No se pudo realizar la acción.'))
        } finally {
            setAccionId(null)
        }
    }

    return (
        <main>
            <h1>Espacios</h1>

            {esAdmin && (
                <p>
                    <Link to="/espacios/nuevo">Nuevo espacio</Link>
                </p>
            )}

            <MapaEspacios />

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {!cargandoInicial && (
                <div className="barra-busqueda">
                    <input
                        type="search"
                        placeholder="Buscar por ID o nombre..."
                        value={busqueda}
                        maxLength={LARGO_MAXIMO_BUSQUEDA}
                        onChange={(event) => {
                            setBusqueda(event.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar espacios"
                    />
                    <select
                        aria-label="Tipo de espacio"
                        value={filtros.tipo ?? ''}
                        onChange={(event) =>
                            handleCambiarFiltro('tipo', event.target.value)
                        }
                    >
                        <option value="">Todos los tipos</option>
                        {TIPOS.map((tipo) => (
                            <option key={tipo} value={tipo}>
                                {ETIQUETAS_TIPO[tipo]}
                            </option>
                        ))}
                    </select>
                    <select
                        aria-label="Ubicación"
                        value={filtros.ubicacion ?? ''}
                        onChange={(event) =>
                            handleCambiarFiltro('ubicacion', event.target.value)
                        }
                    >
                        <option value="">Todas las ubicaciones</option>
                        {UBICACIONES.map((ubicacion) => (
                            <option key={ubicacion} value={ubicacion}>
                                {ETIQUETAS_UBICACION[ubicacion]}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        disabled={espacios.length === 0}
                        onClick={() =>
                            exportarCsv('espacios', espacios, [
                                { titulo: 'ID', valor: (e) => e.id },
                                { titulo: 'Nombre', valor: (e) => e.nombre },
                                {
                                    titulo: 'Tipo',
                                    valor: (e) => ETIQUETAS_TIPO[e.tipo],
                                },
                                {
                                    titulo: 'Ubicación',
                                    valor: (e) =>
                                        ETIQUETAS_UBICACION[e.ubicacion],
                                },
                                {
                                    titulo: 'Estado',
                                    valor: (e) =>
                                        e.activo ? 'Activo' : 'Inactivo',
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
                <p>Cargando espacios...</p>
            ) : espacios.length === 0 ? (
                !error &&
                (terminoCargado ? (
                    <p>No se encontraron espacios para «{terminoCargado}».</p>
                ) : hayFiltros ? (
                    <p>No hay espacios con esos filtros.</p>
                ) : (
                    <p>No hay espacios registrados.</p>
                ))
            ) : (
                <>
                    <table className="tabla-tarjetas">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Nombre</th>
                                <th>Tipo</th>
                                <th>Ubicación</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {espaciosPaginados.map((espacio) => (
                                <tr key={espacio.id}>
                                    <td data-etiqueta="ID">{espacio.id}</td>
                                    <td data-etiqueta="Nombre">
                                        {espacio.nombre}
                                    </td>
                                    <td data-etiqueta="Tipo">
                                        {ETIQUETAS_TIPO[espacio.tipo]}
                                    </td>
                                    <td data-etiqueta="Ubicación">
                                        {ETIQUETAS_UBICACION[espacio.ubicacion]}
                                    </td>
                                    <td data-etiqueta="Estado">
                                        <span
                                            className={
                                                espacio.activo
                                                    ? 'estado-disponible'
                                                    : 'estado-vencido'
                                            }
                                        >
                                            {espacio.activo
                                                ? 'Activo'
                                                : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="acciones">
                                            <Link
                                                to={`/espacios/${espacio.id}`}
                                            >
                                                Ver
                                            </Link>
                                            {esAdmin && (
                                                <>
                                                    {espacio.activo ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                ejecutarAccion(
                                                                    espacio.id,
                                                                    'desactivar',
                                                                )
                                                            }
                                                            disabled={
                                                                accionId ===
                                                                espacio.id
                                                            }
                                                        >
                                                            Desactivar
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                ejecutarAccion(
                                                                    espacio.id,
                                                                    'reactivar',
                                                                )
                                                            }
                                                            disabled={
                                                                accionId ===
                                                                espacio.id
                                                            }
                                                        >
                                                            Reactivar
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            ejecutarAccion(
                                                                espacio.id,
                                                                'eliminar',
                                                            )
                                                        }
                                                        disabled={
                                                            accionId ===
                                                            espacio.id
                                                        }
                                                    >
                                                        Eliminar
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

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
