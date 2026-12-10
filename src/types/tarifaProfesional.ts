import type { TipoEspacio } from './espacio'

export type AlcanceTarifa = 'ESPECIALIDAD' | 'PROFESIONAL'

export interface ProfesionalTarifa {
    id: number
    nombre: string
    apellido: string
    especialidad: string
    matricula: string
}

export interface TarifaProfesional {
    id: number
    alcance: AlcanceTarifa
    especialidad: string | null
    profesionalId: number | null
    tipoEspacio: TipoEspacio
    precioPorHora: string
    fechaDesde: string
    fechaHasta: string | null
    createdAt: string
    updatedAt: string
    profesional: ProfesionalTarifa | null
}

export interface CrearTarifaProfesional {
    alcance: AlcanceTarifa
    especialidad?: string
    profesionalId?: number
    tipoEspacio: TipoEspacio
    precioPorHora: number | string
    fechaDesde: string
    fechaHasta?: string | null
}

export interface ActualizarTarifaProfesional {
    alcance?: AlcanceTarifa
    especialidad?: string | null
    profesionalId?: number | null
    tipoEspacio?: TipoEspacio
    precioPorHora?: number | string
    fechaDesde?: string
    fechaHasta?: string | null
}

export interface FiltrosTarifaProfesional {
    alcance?: AlcanceTarifa
    especialidad?: string
    profesionalId?: number
    tipoEspacio?: TipoEspacio
    vigente?: boolean
    busqueda?: string
}
