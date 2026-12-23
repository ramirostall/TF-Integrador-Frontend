import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarTarifasProfesional } from '../../services/tarifaProfesionalService'
import { listarProfesionales } from '../../services/profesionalService'
import { obtenerUsuarioGuardado } from '../../services/authService'
import type {
    AlcanceTarifa,
    FiltrosTarifaProfesional,
    TarifaProfesional,
} from '../../types/tarifaProfesional'
import type { Profesional } from '../../types/profesional'
import type { TipoEspacio } from '../../types/espacio'
import { nombreCompleto } from '../../utils/formato'
import { obtenerMensajeError } from '../../utils/errores'
import { exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'

const TIPOS: TipoEspacio[] = ['CONSULTORIO', 'GIMNASIO']
const ALCANCES: AlcanceTarifa[] = ['ESPECIALIDAD', 'PROFESIONAL']
const LARGO_MAXIMO_BUSQUEDA = 100

type FiltroVigente = '' | 'true' | 'false'
type CampoFiltro = 'alcance' | 'tipoEspacio' | 'profesionalId' | 'vigente'

function etiquetaTipo(tipo: TipoEspacio) {
    return tipo === 'CONSULTORIO' ? 'Consultorio' : 'Gimnasio'
}

function etiquetaAlcance(alcance: AlcanceTarifa) {
    return alcance === 'ESPECIALIDAD' ? 'Especialidad' : 'Profesional'
}

export function TarifasProfesionalPage() {
    const usuario = obtenerUsuarioGuardado()
    const esAdmin = usuario?.rol === 'ADMIN'

    const [tarifas, setTarifas] = useState<TarifaProfesional[]>([])
    const [profesionales, setProfesionales] = useState<Profesional[]>([])
    const [busqueda, setBusqueda] = useState('')
    const [alcance, setAlcance] = useState<'' | AlcanceTarifa>('')
    const [tipoEspacio, setTipoEspacio] = useState<'' | TipoEspacio>('')
    const [profesionalId, setProfesionalId] = useState('')
    const [vigente, setVigente] = useState<FiltroVigente>('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    // true mientras se recarga por un cambio en los selects de filtros.
    const [recargando, setRecargando] = useState(false)
    const [error, setError] = useState('')

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de
    // tipear. Los selects de filtros no pasan por el debounce.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        if (!esAdmin) return

        async function cargarProfesionales() {
            try {
                setProfesionales(await listarProfesionales())
            } catch {
                setError(
                    'No se pudieron cargar los profesionales para el filtro.',
                )
            }
        }

        cargarProfesionales()
    }, [esAdmin])

    useEffect(() => {
        let activo = true

        async function cargar() {
            setError('')

            const filtros: FiltrosTarifaProfesional = {}
            if (alcance) filtros.alcance = alcance
            if (tipoEspacio) filtros.tipoEspacio = tipoEspacio
            if (profesionalId) filtros.profesionalId = Number(profesionalId)
            if (vigente) filtros.vigente = vigente === 'true'
            if (terminoDebounced) filtros.busqueda = terminoDebounced

            try {
                const datos = await listarTarifasProfesional(filtros)
                if (activo) setTarifas(datos)
            } catch (err) {
                if (activo) {
                    setError(
                        obtenerMensajeError(
                            err,
                            'No se pudieron cargar las tarifas.',
                        ),
                    )
                }
            } finally {
                if (activo) {
                    setTerminoCargado(terminoDebounced)
                    setRecargando(false)
                }
            }
        }

        cargar()

        return () => {
            activo = false
        }
    }, [alcance, tipoEspacio, profesionalId, vigente, terminoDebounced])

    const cargandoInicial = terminoCargado === null
    const cargando = cargandoInicial || recargando
    const buscando = !cargandoInicial && busqueda.trim() !== terminoCargado
    const hayFiltros = Boolean(
        alcance || tipoEspacio || profesionalId || vigente,
    )

    function handleCambiarFiltro(campo: CampoFiltro, valor: string) {
        let actual: string
        if (campo === 'alcance') actual = alcance
        else if (campo === 'tipoEspacio') actual = tipoEspacio
        else if (campo === 'profesionalId') actual = profesionalId
        else actual = vigente

        if (actual === valor) return

        setRecargando(true)
        setError('')
        if (campo === 'alcance') setAlcance(valor as '' | AlcanceTarifa)
        else if (campo === 'tipoEspacio')
            setTipoEspacio(valor as '' | TipoEspacio)
        else if (campo === 'profesionalId') setProfesionalId(valor)
        else setVigente(valor as FiltroVigente)
    }

    return (
        <main>
            <h1>Tarifas de profesionales</h1>

            {esAdmin && (
                <p>
                    <Link to="/tarifas-profesional/nuevo">Nueva tarifa</Link>
                </p>
            )}

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {!cargandoInicial && (
                <div className="barra-busqueda">
                    <input
                        type="search"
                        placeholder="Buscar por ID, especialidad o profesional..."
                        value={busqueda}
                        maxLength={LARGO_MAXIMO_BUSQUEDA}
                        onChange={(event) => setBusqueda(event.target.value)}
                        aria-label="Buscar tarifas"
                    />

                    {esAdmin && (
                        <>
                            <select
                                aria-label="Alcance"
                                value={alcance}
                                onChange={(event) =>
                                    handleCambiarFiltro(
                                        'alcance',
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="">Todos los alcances</option>
                                {ALCANCES.map((opcion) => (
                                    <option key={opcion} value={opcion}>
                                        {etiquetaAlcance(opcion)}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Profesional"
                                value={profesionalId}
                                onChange={(event) =>
                                    handleCambiarFiltro(
                                        'profesionalId',
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="">
                                    Todos los profesionales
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
                        </>
                    )}

                    <select
                        aria-label="Tipo de espacio"
                        value={tipoEspacio}
                        onChange={(event) =>
                            handleCambiarFiltro(
                                'tipoEspacio',
                                event.target.value,
                            )
                        }
                    >
                        <option value="">Todos los espacios</option>
                        {TIPOS.map((opcion) => (
                            <option key={opcion} value={opcion}>
                                {etiquetaTipo(opcion)}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Vigencia"
                        value={vigente}
                        onChange={(event) =>
                            handleCambiarFiltro('vigente', event.target.value)
                        }
                    >
                        <option value="">Todas</option>
                        <option value="true">Vigentes</option>
                        <option value="false">Dadas de baja</option>
                    </select>

                    {tarifas.length > 0 && (
                        <button
                            type="button"
                            onClick={() =>
                                exportarCsv('tarifas-profesional', tarifas, [
                                    { titulo: 'ID', valor: (t) => t.id },
                                    {
                                        titulo: 'Alcance',
                                        valor: (t) =>
                                            etiquetaAlcance(t.alcance),
                                    },
                                    {
                                        titulo: 'Profesional / Especialidad',
                                        valor: (t) =>
                                            t.profesional
                                                ? nombreCompleto(t.profesional)
                                                : (t.especialidad ?? '-'),
                                    },
                                    {
                                        titulo: 'Tipo de espacio',
                                        valor: (t) =>
                                            etiquetaTipo(t.tipoEspacio),
                                    },
                                    {
                                        titulo: 'Precio por hora',
                                        valor: (t) => t.precioPorHora,
                                    },
                                    {
                                        titulo: 'Desde',
                                        valor: (t) => t.fechaDesde,
                                    },
                                    {
                                        titulo: 'Hasta',
                                        valor: (t) => t.fechaHasta ?? '-',
                                    },
                                    {
                                        titulo: 'Estado',
                                        valor: (t) =>
                                            t.fechaHasta === null
                                                ? 'Vigente'
                                                : 'Dada de baja',
                                    },
                                ])
                            }
                        >
                            Exportar CSV
                        </button>
                    )}

                    {buscando && <span aria-live="polite"> Buscando...</span>}
                </div>
            )}

            {cargando ? (
                <p>Cargando tarifas...</p>
            ) : tarifas.length === 0 ? (
                !error &&
                (terminoCargado ? (
                    <p>No se encontraron tarifas para «{terminoCargado}».</p>
                ) : hayFiltros ? (
                    <p>No hay tarifas con esos filtros.</p>
                ) : (
                    <p>No hay tarifas registradas.</p>
                ))
            ) : (
                <table className="tabla-tarjetas">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Alcance</th>
                            <th>Profesional / Especialidad</th>
                            <th>Tipo de espacio</th>
                            <th>Precio por hora</th>
                            <th>Desde</th>
                            <th>Hasta</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tarifas.map((tarifa) => (
                            <tr key={tarifa.id}>
                                <td data-etiqueta="ID">{tarifa.id}</td>
                                <td data-etiqueta="Alcance">
                                    {etiquetaAlcance(tarifa.alcance)}
                                </td>
                                <td data-etiqueta="Profesional / Especialidad">
                                    {tarifa.profesional
                                        ? nombreCompleto(tarifa.profesional)
                                        : (tarifa.especialidad ?? '-')}
                                </td>
                                <td data-etiqueta="Tipo de espacio">
                                    {etiquetaTipo(tarifa.tipoEspacio)}
                                </td>
                                <td data-etiqueta="Precio por hora">
                                    {tarifa.precioPorHora}
                                </td>
                                <td data-etiqueta="Desde">
                                    {tarifa.fechaDesde}
                                </td>
                                <td data-etiqueta="Hasta">
                                    {tarifa.fechaHasta ?? '-'}
                                </td>
                                <td data-etiqueta="Estado">
                                    <span
                                        className={
                                            tarifa.fechaHasta === null
                                                ? 'estado-disponible'
                                                : 'estado-vencido'
                                        }
                                    >
                                        {tarifa.fechaHasta === null
                                            ? 'Vigente'
                                            : 'Dada de baja'}
                                    </span>
                                </td>
                                <td>
                                    <div className="acciones">
                                        <Link
                                            to={`/tarifas-profesional/${tarifa.id}`}
                                        >
                                            Ver
                                        </Link>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </main>
    )
}
