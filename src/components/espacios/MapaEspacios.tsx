import { useEffect, useMemo, useState } from 'react'
import { obtenerOcupacion } from '../../services/espacioService'
import type { AsignacionOcupacion, EspacioOcupacion } from '../../types/espacio'
import type { DiaSemana } from '../../types/agenda'
import { formatearHora, fechaHoy } from '../../utils/formato'
import { obtenerMensajeError } from '../../utils/errores'

type SlotId =
    | 'gimnasio-adelante'
    | 'consultorio-1'
    | 'consultorio-2'
    | 'consultorio-3'
    | 'gimnasio-atras'
    | 'consultorio-atras'

interface SlotDef {
    id: SlotId
    label: string
    sector: 'ADELANTE' | 'ATRAS'
    x: number
    y: number
    width: number
    height: number
    nombres: string[]
}

const SLOTS_ADELANTE: SlotDef[] = [
    {
        id: 'gimnasio-adelante',
        label: 'Gimnasio adelante',
        sector: 'ADELANTE',
        x: 10,
        y: 10,
        width: 220,
        height: 260,
        nombres: ['gimnasio adelante', 'gimnasio 1'],
    },
    {
        id: 'consultorio-3',
        label: 'Consultorio 3',
        sector: 'ADELANTE',
        x: 240,
        y: 150,
        width: 170,
        height: 120,
        nombres: ['consultorio 3'],
    },
    {
        id: 'consultorio-2',
        label: 'Consultorio 2',
        sector: 'ADELANTE',
        x: 420,
        y: 150,
        width: 170,
        height: 120,
        nombres: ['consultorio 2'],
    },
    {
        id: 'consultorio-1',
        label: 'Consultorio 1',
        sector: 'ADELANTE',
        x: 420,
        y: 10,
        width: 170,
        height: 130,
        nombres: ['consultorio 1'],
    },
]

const SLOTS_ATRAS: SlotDef[] = [
    {
        id: 'gimnasio-atras',
        label: 'Gimnasio atrás',
        sector: 'ATRAS',
        x: 10,
        y: 10,
        width: 580,
        height: 200,
        nombres: ['gimnasio atras', 'gimnasio atrás', 'gimnasio 2'],
    },
    {
        id: 'consultorio-atras',
        label: 'Consultorio atrás',
        sector: 'ATRAS',
        x: 24,
        y: 96,
        width: 220,
        height: 100,
        nombres: ['consultorio atras', 'consultorio atrás'],
    },
]

const TODOS_LOS_SLOTS = [...SLOTS_ADELANTE, ...SLOTS_ATRAS]

const DIAS: DiaSemana[] = [
    'DOMINGO',
    'LUNES',
    'MARTES',
    'MIERCOLES',
    'JUEVES',
    'VIERNES',
    'SABADO',
]

const PALETA = [
    '#2f855a',
    '#2b6cb0',
    '#c05621',
    '#805ad5',
    '#b83280',
    '#0d9488',
    '#a16207',
    '#4a5568',
]

function normalizar(texto: string): string {
    return texto
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
}

function diaSemanaDeFecha(fecha: string): DiaSemana {
    const [anio, mes, dia] = fecha.split('-').map(Number)
    return DIAS[new Date(anio, mes - 1, dia).getDay()]
}

function aMinutos(hora: string): number {
    const [h, m] = hora.split(':').map(Number)
    return h * 60 + m
}

function solapa(
    inicioA: string,
    finA: string,
    inicioB: string,
    finB: string,
): boolean {
    return (
        aMinutos(inicioA) < aMinutos(finB) && aMinutos(inicioB) < aMinutos(finA)
    )
}

function colorProfesional(id: number): string {
    return PALETA[id % PALETA.length]
}

function nombreProfesional(asig: AsignacionOcupacion): string {
    return `${asig.profesional.apellido}, ${asig.profesional.nombre}`
}

function aplicaAsignacion(
    asig: AsignacionOcupacion,
    fecha: string,
    diaSemana: DiaSemana,
    horaDesde: string,
    horaHasta: string,
): boolean {
    if (asig.tipo === 'FIJA') {
        if (asig.diaSemana !== diaSemana) return false
    } else if (asig.fecha !== fecha) {
        return false
    }

    if (horaDesde && horaHasta) {
        return solapa(asig.horaInicio, asig.horaFin, horaDesde, horaHasta)
    }
    if (horaDesde) {
        return aMinutos(asig.horaFin) > aMinutos(horaDesde)
    }
    if (horaHasta) {
        return aMinutos(asig.horaInicio) < aMinutos(horaHasta)
    }
    return true
}

interface InfoSlot {
    espacio: EspacioOcupacion | null
    asignaciones: AsignacionOcupacion[]
}

export function MapaEspacios() {
    const [fecha, setFecha] = useState(fechaHoy())
    const [horaDesde, setHoraDesde] = useState('')
    const [horaHasta, setHoraHasta] = useState('')
    const [espacios, setEspacios] = useState<EspacioOcupacion[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState('')
    const [seleccionado, setSeleccionado] = useState<SlotId | null>(null)

    useEffect(() => {
        if (!fecha) return
        let vigente = true

        async function cargar() {
            setCargando(true)
            try {
                const datos = await obtenerOcupacion(fecha, fecha)
                if (vigente) {
                    setEspacios(datos)
                    setError('')
                }
            } catch (err) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            err,
                            'No se pudo cargar la ocupación de espacios.',
                        ),
                    )
                }
            } finally {
                if (vigente) setCargando(false)
            }
        }

        cargar()
        return () => {
            vigente = false
        }
    }, [fecha])

    const diaSemana = useMemo(() => {
        if (!fecha) return null
        return diaSemanaDeFecha(fecha)
    }, [fecha])

    const infoPorSlot = useMemo(() => {
        const usados = new Set<number>()
        const mapa = new Map<SlotId, InfoSlot>()

        for (const slot of TODOS_LOS_SLOTS) {
            const espacio =
                espacios.find((e) => {
                    if (usados.has(e.id)) return false
                    return slot.nombres.includes(normalizar(e.nombre))
                }) ?? null
            if (espacio) usados.add(espacio.id)

            const asignaciones =
                espacio && diaSemana
                    ? espacio.asignaciones.filter((a) =>
                          aplicaAsignacion(
                              a,
                              fecha,
                              diaSemana,
                              horaDesde,
                              horaHasta,
                          ),
                      )
                    : []

            mapa.set(slot.id, { espacio, asignaciones })
        }

        return mapa
    }, [espacios, fecha, diaSemana, horaDesde, horaHasta])

    const espaciosSinSlot = useMemo(() => {
        const idsEnMapa = new Set<number>()
        for (const info of infoPorSlot.values()) {
            if (info.espacio) idsEnMapa.add(info.espacio.id)
        }
        return espacios.filter((e) => !idsEnMapa.has(e.id))
    }, [espacios, infoPorSlot])

    const slotSeleccionado = seleccionado
        ? (TODOS_LOS_SLOTS.find((s) => s.id === seleccionado) ?? null)
        : null
    const infoSeleccionada = seleccionado ? infoPorSlot.get(seleccionado) : null

    return (
        <section className="mapa-espacios" aria-label="Mapa de espacios">
            <div className="mapa-espacios-encabezado">
                <div>
                    <h2>Mapa de espacios</h2>
                    <p>Disponibilidad por día y horario.</p>
                </div>
                <div className="mapa-espacios-filtros">
                    <label>
                        Día
                        <input
                            type="date"
                            value={fecha}
                            onChange={(e) => setFecha(e.target.value)}
                        />
                    </label>
                    <label>
                        Desde
                        <input
                            type="time"
                            value={horaDesde}
                            onChange={(e) => setHoraDesde(e.target.value)}
                        />
                    </label>
                    <label>
                        Hasta
                        <input
                            type="time"
                            value={horaHasta}
                            onChange={(e) => setHoraHasta(e.target.value)}
                        />
                    </label>
                </div>
            </div>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            <div className="mapa-espacios-leyenda">
                <span className="leyenda-item">
                    <span className="leyenda-muestra leyenda-libre" /> Libre
                </span>
                <span className="leyenda-item">
                    <span className="leyenda-muestra leyenda-ocupado" /> Ocupado
                    (fija: sólido / específica: rayado)
                </span>
                <span className="leyenda-item">
                    <span className="leyenda-muestra leyenda-sin-config" /> Sin
                    configurar
                </span>
            </div>

            {cargando ? (
                <p>Cargando mapa...</p>
            ) : (
                <div className="mapa-espacios-layout">
                    <div className="mapa-espacios-planos">
                        <PlanoSector
                            titulo="Sector adelante"
                            ancho={600}
                            alto={280}
                            slots={SLOTS_ADELANTE}
                            infoPorSlot={infoPorSlot}
                            seleccionado={seleccionado}
                            onSeleccionar={setSeleccionado}
                        />
                        <PlanoSector
                            titulo="Sector atrás"
                            ancho={600}
                            alto={220}
                            slots={SLOTS_ATRAS}
                            infoPorSlot={infoPorSlot}
                            seleccionado={seleccionado}
                            onSeleccionar={setSeleccionado}
                        />
                    </div>

                    <div className="mapa-espacios-detalle" aria-live="polite">
                        <h3>Detalle</h3>
                        {!slotSeleccionado || !infoSeleccionada ? (
                            <p>Seleccioná un espacio para ver su detalle.</p>
                        ) : !infoSeleccionada.espacio ? (
                            <>
                                <p>
                                    <strong>{slotSeleccionado.label}</strong>
                                </p>
                                <p>Espacio sin configurar en el sistema.</p>
                            </>
                        ) : (
                            <>
                                <p>
                                    <strong>
                                        {infoSeleccionada.espacio.nombre}
                                    </strong>
                                </p>
                                <p>
                                    {infoSeleccionada.espacio.tipo ===
                                    'GIMNASIO'
                                        ? 'Gimnasio'
                                        : 'Consultorio'}{' '}
                                    ·{' '}
                                    {infoSeleccionada.espacio.ubicacion ===
                                    'ADELANTE'
                                        ? 'Adelante'
                                        : 'Atrás'}{' '}
                                    ·{' '}
                                    {infoSeleccionada.espacio.activo
                                        ? 'Activo'
                                        : 'Inactivo'}
                                </p>
                                {!infoSeleccionada.espacio.activo ? (
                                    <p>Este espacio está inactivo.</p>
                                ) : infoSeleccionada.asignaciones.length ===
                                  0 ? (
                                    <p>Libre en el horario seleccionado.</p>
                                ) : (
                                    <ul className="mapa-detalle-lista">
                                        {infoSeleccionada.asignaciones.map(
                                            (a) => (
                                                <li key={a.id}>
                                                    <span
                                                        className="mapa-detalle-color"
                                                        style={{
                                                            background:
                                                                a.tipo ===
                                                                'FIJA'
                                                                    ? colorProfesional(
                                                                          a
                                                                              .profesional
                                                                              .id,
                                                                      )
                                                                    : undefined,
                                                            backgroundImage:
                                                                a.tipo ===
                                                                'ESPECIFICA'
                                                                    ? patronRayas(
                                                                          colorProfesional(
                                                                              a
                                                                                  .profesional
                                                                                  .id,
                                                                          ),
                                                                      )
                                                                    : undefined,
                                                        }}
                                                    />
                                                    <span>
                                                        {nombreProfesional(a)} ·{' '}
                                                        {formatearHora(
                                                            a.horaInicio,
                                                        )}
                                                        -
                                                        {formatearHora(
                                                            a.horaFin,
                                                        )}{' '}
                                                        ·{' '}
                                                        {a.tipo === 'FIJA'
                                                            ? `Fija (${a.diaSemana?.toLowerCase() ?? ''})`
                                                            : 'Específica'}
                                                    </span>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            {espaciosSinSlot.length > 0 && (
                <p className="mapa-espacios-nota">
                    Espacios sin ubicación en el mapa:{' '}
                    {espaciosSinSlot.map((e) => e.nombre).join(', ')}.
                </p>
            )}
        </section>
    )
}

function patronRayas(color: string): string {
    return `repeating-linear-gradient(45deg, ${color}, ${color} 5px, rgba(255,255,255,0.75) 5px, rgba(255,255,255,0.75) 10px)`
}

function PlanoSector({
    titulo,
    ancho,
    alto,
    slots,
    infoPorSlot,
    seleccionado,
    onSeleccionar,
}: {
    titulo: string
    ancho: number
    alto: number
    slots: SlotDef[]
    infoPorSlot: Map<SlotId, InfoSlot>
    seleccionado: SlotId | null
    onSeleccionar: (id: SlotId) => void
}) {
    return (
        <div className="plano-sector">
            <p className="plano-sector-titulo">{titulo}</p>
            <svg
                viewBox={`0 0 ${ancho} ${alto}`}
                className="plano-sector-svg"
                role="img"
                aria-label={titulo}
            >
                <defs>
                    {slots.flatMap((slot) => {
                        const info = infoPorSlot.get(slot.id)
                        const asignaciones = info?.asignaciones ?? []
                        return asignaciones
                            .filter((a) => a.tipo === 'ESPECIFICA')
                            .map((a) => {
                                const color = colorProfesional(a.profesional.id)
                                return (
                                    <pattern
                                        key={`pat-${slot.id}-${a.id}`}
                                        id={`pat-${slot.id}-${a.id}`}
                                        patternUnits="userSpaceOnUse"
                                        width="10"
                                        height="10"
                                        patternTransform="rotate(45)"
                                    >
                                        <line
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="10"
                                            stroke={color}
                                            strokeWidth="8"
                                        />
                                    </pattern>
                                )
                            })
                    })}
                </defs>
                <rect
                    x="2"
                    y="2"
                    width={ancho - 4}
                    height={alto - 4}
                    rx="6"
                    className="plano-marco"
                />
                {slots.map((slot) => {
                    const info = infoPorSlot.get(slot.id)
                    return (
                        <SlotRect
                            key={slot.id}
                            slot={slot}
                            info={info}
                            seleccionado={seleccionado === slot.id}
                            onSeleccionar={onSeleccionar}
                        />
                    )
                })}
            </svg>
        </div>
    )
}

function SlotRect({
    slot,
    info,
    seleccionado,
    onSeleccionar,
}: {
    slot: SlotDef
    info: InfoSlot | undefined
    seleccionado: boolean
    onSeleccionar: (id: SlotId) => void
}) {
    const espacio = info?.espacio ?? null
    const asignaciones = info?.asignaciones ?? []
    const sinConfigurar = !espacio
    const inactivo = espacio?.activo === false
    const ocupado = asignaciones.length > 0

    let fill: string
    let fillOpacity = 1
    let stroke: string

    if (sinConfigurar) {
        fill = 'color-mix(in srgb, var(--border) 35%, transparent)'
        stroke = 'color-mix(in srgb, var(--text) 25%, transparent)'
    } else if (inactivo) {
        fill = 'color-mix(in srgb, var(--text) 18%, transparent)'
        stroke = 'color-mix(in srgb, var(--text) 35%, transparent)'
    } else if (ocupado) {
        const principal = asignaciones[0]
        const color = colorProfesional(principal.profesional.id)
        if (principal.tipo === 'ESPECIFICA') {
            fill = `url(#pat-${slot.id}-${principal.id})`
        } else {
            fill = color
            fillOpacity = 0.78
        }
        stroke = colorProfesional(principal.profesional.id)
    } else {
        fill = 'color-mix(in srgb, #4ade80 18%, var(--surface))'
        stroke = '#4a9a6a'
    }

    const titulo = espacio ? espacio.nombre : slot.label
    const sub = sinConfigurar
        ? 'Sin configurar'
        : inactivo
          ? 'Inactivo'
          : ocupado
            ? asignaciones
                  .map(
                      (a) =>
                          `${nombreProfesional(a)} ${formatearHora(a.horaInicio)}-${formatearHora(a.horaFin)} (${a.tipo === 'FIJA' ? 'fija' : 'específica'})`,
                  )
                  .join(' | ')
            : 'Libre'

    return (
        <g
            data-space-id={espacio?.id}
            className={`plano-slot${seleccionado ? ' plano-slot-seleccionado' : ''}${ocupado ? ' plano-slot-ocupado' : ''}`}
            onClick={() => onSeleccionar(slot.id)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSeleccionar(slot.id)
                }
            }}
            tabIndex={0}
            role="button"
            aria-pressed={seleccionado}
            aria-label={`${titulo}. ${sub}`}
        >
            <title>{`${titulo}: ${sub}`}</title>
            <rect
                x={slot.x}
                y={slot.y}
                width={slot.width}
                height={slot.height}
                rx="6"
                fill={fill}
                fillOpacity={fillOpacity}
                stroke={stroke}
                strokeWidth={seleccionado ? 3 : 1.5}
            />
            {ocupado && asignaciones[0].tipo === 'ESPECIFICA' && (
                <rect
                    x={slot.x}
                    y={slot.y}
                    width={slot.width}
                    height={slot.height}
                    rx="6"
                    fill="rgba(255,255,255,0.35)"
                />
            )}
            <text
                x={slot.x + slot.width / 2}
                y={slot.y + slot.height / 2 - (ocupado ? 6 : 0)}
                textAnchor="middle"
                dominantBaseline="middle"
                className="plano-slot-nombre"
            >
                {titulo}
            </text>
            <text
                x={slot.x + slot.width / 2}
                y={slot.y + slot.height / 2 + 16}
                textAnchor="middle"
                dominantBaseline="middle"
                className="plano-slot-estado"
            >
                {sinConfigurar
                    ? 'Sin configurar'
                    : inactivo
                      ? 'Inactivo'
                      : ocupado
                        ? `${asignaciones.length} asignación${asignaciones.length > 1 ? 'es' : ''}`
                        : 'Libre'}
            </text>
        </g>
    )
}
