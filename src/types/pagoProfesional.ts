import type { DiaSemana } from './agenda'
import type { TipoAsignacion, TipoEspacio } from './espacio'
import type { AlcanceTarifa, ProfesionalTarifa } from './tarifaProfesional'

export type EstadoPagoProfesional = 'PAGADO'

export interface UsuarioConfirmadorPago {
    id: number
    email: string
}

export interface PagoProfesional {
    id: number
    profesionalId: number
    periodo: string
    tipoEspacio: TipoEspacio
    horasCalculadas: string
    montoCalculado: string | null
    montoConfirmado: string
    comentario: string | null
    estado: EstadoPagoProfesional
    fechaPago: string
    confirmadoPorUsuarioId: number | null
    createdAt: string
    updatedAt: string
    profesional: ProfesionalTarifa
    confirmadoPor: UsuarioConfirmadorPago | null
}

export interface CrearPagoProfesional {
    profesionalId: number
    periodo: string
    tipoEspacio: TipoEspacio
    horasCalculadas: number | string
    montoCalculado?: number | string | null
    montoConfirmado: number | string
    comentario?: string | null
    fechaPago: string
}

export interface ActualizarPagoProfesional {
    montoConfirmado?: number | string
    comentario?: string | null
    fechaPago?: string
}

export interface FiltrosPagoProfesional {
    profesionalId?: number
    periodo?: string
    tipoEspacio?: TipoEspacio
}

export interface TarifaAplicadaCalculo {
    id: number
    alcance: AlcanceTarifa
    precioPorHora: string
    fechaDesde: string
    fechaHasta: string | null
}

export interface DetalleCalculoPagoProfesional {
    asignacionId: number
    tipo: TipoAsignacion
    diaSemana: DiaSemana | null
    fecha: string
    horaInicio: string
    horaFin: string
    horas: string
    monto: string | null
    tarifaId: number | null
}

export interface ItemCalculoPagoProfesional {
    tipoEspacio: TipoEspacio
    horasCalculadas: string
    montoCalculado: string | null
    tarifaAplicada: TarifaAplicadaCalculo | null
    tarifasAplicadas: TarifaAplicadaCalculo[]
    detalle: DetalleCalculoPagoProfesional[]
    observaciones: string[]
}

export interface ResultadoCalculoPagoProfesional {
    profesionalId: number
    periodo: string
    items: ItemCalculoPagoProfesional[]
}

export interface FiltrosCalculoPagoProfesional {
    profesionalId: number
    periodo: string
    tipoEspacio?: TipoEspacio
}
