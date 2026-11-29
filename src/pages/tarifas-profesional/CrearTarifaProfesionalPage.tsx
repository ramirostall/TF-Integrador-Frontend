import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { crearTarifaProfesional } from '../../services/tarifaProfesionalService'
import { listarProfesionales } from '../../services/profesionalService'
import type {
    AlcanceTarifa,
    CrearTarifaProfesional,
} from '../../types/tarifaProfesional'
import type { Profesional } from '../../types/profesional'
import type { TipoEspacio } from '../../types/espacio'
import { nombreCompleto } from '../../utils/formato'
import { obtenerMensajeError } from '../../utils/errores'

const ALCANCES: AlcanceTarifa[] = ['ESPECIALIDAD', 'PROFESIONAL']
const TIPOS: TipoEspacio[] = ['CONSULTORIO', 'GIMNASIO']

function esPrecioValido(valor: string) {
    return /^\d+(\.\d{1,2})?$/.test(valor) && Number(valor) > 0
}

function esFechaValida(valor: string) {
    return /^\d{4}-\d{2}-\d{2}$/.test(valor)
}

function etiquetaAlcance(alcance: AlcanceTarifa) {
    return alcance === 'ESPECIALIDAD' ? 'Especialidad' : 'Profesional'
}

function etiquetaTipo(tipo: TipoEspacio) {
    return tipo === 'CONSULTORIO' ? 'Consultorio' : 'Gimnasio'
}

export function CrearTarifaProfesionalPage() {
    const navigate = useNavigate()

    const [alcance, setAlcance] = useState<AlcanceTarifa>('ESPECIALIDAD')
    const [especialidad, setEspecialidad] = useState('')
    const [profesionalId, setProfesionalId] = useState('')
    const [profesionales, setProfesionales] = useState<Profesional[]>([])
    const [tipoEspacio, setTipoEspacio] = useState<TipoEspacio>('CONSULTORIO')
    const [precioPorHora, setPrecioPorHora] = useState('')
    const [fechaDesde, setFechaDesde] = useState('')
    const [fechaHasta, setFechaHasta] = useState('')
    const [error, setError] = useState('')
    const [guardando, setGuardando] = useState(false)

    useEffect(() => {
        async function cargar() {
            try {
                setProfesionales(await listarProfesionales())
            } catch {
                setError('No se pudieron cargar los profesionales.')
            }
        }

        cargar()
    }, [])

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        if (!esPrecioValido(precioPorHora)) {
            setError(
                'El precio por hora debe ser un número mayor a 0 con hasta 2 decimales.',
            )
            return
        }
        if (!esFechaValida(fechaDesde)) {
            setError('La fecha de inicio debe tener formato YYYY-MM-DD.')
            return
        }
        if (fechaHasta && !esFechaValida(fechaHasta)) {
            setError('La fecha de fin debe tener formato YYYY-MM-DD.')
            return
        }
        if (fechaHasta && fechaDesde > fechaHasta) {
            setError(
                'La fecha de inicio no puede ser posterior a la fecha de fin.',
            )
            return
        }

        const datos: CrearTarifaProfesional = {
            alcance,
            tipoEspacio,
            precioPorHora,
            fechaDesde,
        }

        if (alcance === 'ESPECIALIDAD') {
            if (!especialidad.trim()) {
                setError('Ingresá la especialidad.')
                return
            }
            datos.especialidad = especialidad.trim()
        } else {
            if (!profesionalId) {
                setError('Seleccioná un profesional.')
                return
            }
            datos.profesionalId = Number(profesionalId)
        }

        if (fechaHasta) datos.fechaHasta = fechaHasta

        setGuardando(true)
        try {
            const creada = await crearTarifaProfesional(datos)
            navigate(`/tarifas-profesional/${creada.id}`)
        } catch (err) {
            setError(obtenerMensajeError(err, 'No se pudo crear la tarifa.'))
        } finally {
            setGuardando(false)
        }
    }

    return (
        <main>
            <h1>Nueva tarifa de profesional</h1>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="alcance">Alcance</label>
                    <select
                        id="alcance"
                        value={alcance}
                        onChange={(event) =>
                            setAlcance(event.target.value as AlcanceTarifa)
                        }
                    >
                        {ALCANCES.map((opcion) => (
                            <option key={opcion} value={opcion}>
                                {etiquetaAlcance(opcion)}
                            </option>
                        ))}
                    </select>
                </div>

                {alcance === 'ESPECIALIDAD' ? (
                    <div>
                        <label htmlFor="especialidad">Especialidad</label>
                        <input
                            id="especialidad"
                            value={especialidad}
                            required
                            onChange={(event) =>
                                setEspecialidad(event.target.value)
                            }
                        />
                    </div>
                ) : (
                    <div>
                        <label htmlFor="profesionalId">Profesional</label>
                        <select
                            id="profesionalId"
                            value={profesionalId}
                            required
                            onChange={(event) =>
                                setProfesionalId(event.target.value)
                            }
                        >
                            <option value="">Seleccionar profesional</option>
                            {profesionales.map((profesional) => (
                                <option
                                    key={profesional.id}
                                    value={profesional.id}
                                >
                                    {nombreCompleto(profesional)}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div>
                    <label htmlFor="tipoEspacio">Tipo de espacio</label>
                    <select
                        id="tipoEspacio"
                        value={tipoEspacio}
                        onChange={(event) =>
                            setTipoEspacio(event.target.value as TipoEspacio)
                        }
                    >
                        {TIPOS.map((opcion) => (
                            <option key={opcion} value={opcion}>
                                {etiquetaTipo(opcion)}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="precioPorHora">Precio por hora</label>
                    <input
                        id="precioPorHora"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={precioPorHora}
                        required
                        onChange={(event) =>
                            setPrecioPorHora(event.target.value)
                        }
                    />
                </div>

                <div>
                    <label htmlFor="fechaDesde">Fecha de inicio</label>
                    <input
                        id="fechaDesde"
                        type="date"
                        value={fechaDesde}
                        required
                        onChange={(event) => setFechaDesde(event.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="fechaHasta">Fecha de fin (opcional)</label>
                    <input
                        id="fechaHasta"
                        type="date"
                        value={fechaHasta}
                        onChange={(event) => setFechaHasta(event.target.value)}
                    />
                </div>

                <button type="submit" disabled={guardando}>
                    {guardando ? 'Creando...' : 'Crear tarifa'}
                </button>
            </form>

            <p>
                <Link to="/tarifas-profesional">Volver al listado</Link>
            </p>
        </main>
    )
}
