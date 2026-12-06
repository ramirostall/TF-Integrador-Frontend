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

const TIPOS: TipoEspacio[] = ['CONSULTORIO', 'GIMNASIO']
const ALCANCES: AlcanceTarifa[] = ['ESPECIALIDAD', 'PROFESIONAL']

type FiltroVigente = '' | 'true' | 'false'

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
    const [alcance, setAlcance] = useState<'' | AlcanceTarifa>('')
    const [tipoEspacio, setTipoEspacio] = useState<'' | TipoEspacio>('')
    const [profesionalId, setProfesionalId] = useState('')
    const [vigente, setVigente] = useState<FiltroVigente>('')
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(true)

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
            setCargando(true)
            setError('')

            const filtros: FiltrosTarifaProfesional = {}
            if (alcance) filtros.alcance = alcance
            if (tipoEspacio) filtros.tipoEspacio = tipoEspacio
            if (profesionalId) filtros.profesionalId = Number(profesionalId)
            if (vigente) filtros.vigente = vigente === 'true'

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
                if (activo) setCargando(false)
            }
        }

        cargar()

        return () => {
            activo = false
        }
    }, [alcance, tipoEspacio, profesionalId, vigente])

    if (cargando) return <p>Cargando tarifas...</p>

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

            <div style={{ marginTop: '16px', marginBottom: '12px' }}>
                {esAdmin && (
                    <>
                        <select
                            aria-label="Alcance"
                            value={alcance}
                            onChange={(event) =>
                                setAlcance(
                                    event.target.value as '' | AlcanceTarifa,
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
                                setProfesionalId(event.target.value)
                            }
                        >
                            <option value="">Todos los profesionales</option>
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
                        setTipoEspacio(event.target.value as '' | TipoEspacio)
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
                        setVigente(event.target.value as FiltroVigente)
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
                                    valor: (t) => etiquetaAlcance(t.alcance),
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
                                    valor: (t) => etiquetaTipo(t.tipoEspacio),
                                },
                                {
                                    titulo: 'Precio por hora',
                                    valor: (t) => t.precioPorHora,
                                },
                                { titulo: 'Desde', valor: (t) => t.fechaDesde },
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
            </div>

            {tarifas.length === 0 ? (
                <p>No hay tarifas registradas.</p>
            ) : (
                <table>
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
                                <td>{tarifa.id}</td>
                                <td>{etiquetaAlcance(tarifa.alcance)}</td>
                                <td>
                                    {tarifa.profesional
                                        ? nombreCompleto(tarifa.profesional)
                                        : (tarifa.especialidad ?? '-')}
                                </td>
                                <td>{etiquetaTipo(tarifa.tipoEspacio)}</td>
                                <td>{tarifa.precioPorHora}</td>
                                <td>{tarifa.fechaDesde}</td>
                                <td>{tarifa.fechaHasta ?? '-'}</td>
                                <td>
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
