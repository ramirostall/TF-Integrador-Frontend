import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarPagosProfesional } from '../../services/pagoProfesionalService'
import { listarProfesionales } from '../../services/profesionalService'
import { obtenerUsuarioGuardado } from '../../services/authService'
import type {
    FiltrosPagoProfesional,
    PagoProfesional,
} from '../../types/pagoProfesional'
import type { Profesional } from '../../types/profesional'
import type { TipoEspacio } from '../../types/espacio'
import { nombreCompleto } from '../../utils/formato'
import { obtenerMensajeError } from '../../utils/errores'
import { exportarCsv } from '../../utils/exportar'

const TIPOS: TipoEspacio[] = ['CONSULTORIO', 'GIMNASIO']

function etiquetaTipo(tipo: TipoEspacio) {
    return tipo === 'CONSULTORIO' ? 'Consultorio' : 'Gimnasio'
}

export function PagosProfesionalPage() {
    const usuario = obtenerUsuarioGuardado()
    const esAdmin = usuario?.rol === 'ADMIN'

    const [pagos, setPagos] = useState<PagoProfesional[]>([])
    const [profesionales, setProfesionales] = useState<Profesional[]>([])
    const [profesionalId, setProfesionalId] = useState(
        esAdmin ? '' : String(usuario?.id ?? ''),
    )
    const [periodo, setPeriodo] = useState('')
    const [tipoEspacio, setTipoEspacio] = useState<'' | TipoEspacio>('')
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(true)

    useEffect(() => {
        if (!esAdmin) return

        async function cargar() {
            try {
                setProfesionales(await listarProfesionales())
            } catch {
                setError('No se pudieron cargar los profesionales.')
            }
        }

        cargar()
    }, [esAdmin])

    useEffect(() => {
        let activo = true

        async function cargar() {
            setCargando(true)
            setError('')

            const filtros: FiltrosPagoProfesional = {}
            if (profesionalId) filtros.profesionalId = Number(profesionalId)
            if (periodo) filtros.periodo = periodo
            if (tipoEspacio) filtros.tipoEspacio = tipoEspacio

            try {
                const datos = await listarPagosProfesional(filtros)
                if (activo) setPagos(datos)
            } catch (err) {
                if (activo) {
                    setError(
                        obtenerMensajeError(
                            err,
                            'No se pudieron cargar los pagos.',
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
    }, [profesionalId, periodo, tipoEspacio])

    if (cargando) return <p>Cargando pagos...</p>

    return (
        <main>
            <h1>Pagos de profesionales</h1>

            <p>
                <Link to="/pagos-profesional/calculo">Calcular pago</Link>
            </p>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            <div className="barra-busqueda">
                {esAdmin && (
                    <select
                        aria-label="Profesional"
                        value={profesionalId}
                        onChange={(event) =>
                            setProfesionalId(event.target.value)
                        }
                    >
                        <option value="">Todos los profesionales</option>
                        {profesionales.map((profesional) => (
                            <option key={profesional.id} value={profesional.id}>
                                {nombreCompleto(profesional)}
                            </option>
                        ))}
                    </select>
                )}

                <input
                    aria-label="Periodo"
                    type="month"
                    value={periodo}
                    onChange={(event) => setPeriodo(event.target.value)}
                />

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

                {pagos.length > 0 && (
                    <button
                        type="button"
                        onClick={() =>
                            exportarCsv('pagos-profesional', pagos, [
                                { titulo: 'ID', valor: (p) => p.id },
                                {
                                    titulo: 'Profesional',
                                    valor: (p) => nombreCompleto(p.profesional),
                                },
                                { titulo: 'Periodo', valor: (p) => p.periodo },
                                {
                                    titulo: 'Tipo de espacio',
                                    valor: (p) => etiquetaTipo(p.tipoEspacio),
                                },
                                {
                                    titulo: 'Horas',
                                    valor: (p) => p.horasCalculadas,
                                },
                                {
                                    titulo: 'Monto calculado',
                                    valor: (p) => p.montoCalculado ?? '-',
                                },
                                {
                                    titulo: 'Monto confirmado',
                                    valor: (p) => p.montoConfirmado,
                                },
                                { titulo: 'Estado', valor: (p) => p.estado },
                                {
                                    titulo: 'Fecha de pago',
                                    valor: (p) => p.fechaPago,
                                },
                            ])
                        }
                    >
                        Exportar CSV
                    </button>
                )}
            </div>

            {pagos.length === 0 ? (
                <p>No hay pagos registrados.</p>
            ) : (
                <table className="tabla-tarjetas">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Profesional</th>
                            <th>Periodo</th>
                            <th>Tipo de espacio</th>
                            <th>Horas</th>
                            <th>Monto calculado</th>
                            <th>Monto confirmado</th>
                            <th>Estado</th>
                            <th>Fecha de pago</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pagos.map((pago) => (
                            <tr key={pago.id}>
                                <td data-etiqueta="ID">{pago.id}</td>
                                <td data-etiqueta="Profesional">
                                    {nombreCompleto(pago.profesional)}
                                </td>
                                <td data-etiqueta="Periodo">{pago.periodo}</td>
                                <td data-etiqueta="Tipo de espacio">
                                    {etiquetaTipo(pago.tipoEspacio)}
                                </td>
                                <td data-etiqueta="Horas">
                                    {pago.horasCalculadas}
                                </td>
                                <td data-etiqueta="Monto calculado">
                                    {pago.montoCalculado ?? '-'}
                                </td>
                                <td data-etiqueta="Monto confirmado">
                                    {pago.montoConfirmado}
                                </td>
                                <td data-etiqueta="Estado">
                                    <span className="estado-disponible">
                                        {pago.estado}
                                    </span>
                                </td>
                                <td data-etiqueta="Fecha de pago">
                                    {pago.fechaPago}
                                </td>
                                <td>
                                    <div className="acciones">
                                        <Link
                                            to={`/pagos-profesional/${pago.id}`}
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
