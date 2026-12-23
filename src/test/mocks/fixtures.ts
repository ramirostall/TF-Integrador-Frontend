import type { Agenda } from '../../types/agenda'
import type { Paciente } from '../../types/paciente'
import type { Espacio } from '../../types/espacio'
import type { AsignacionEspacio } from '../../types/asignacionEspacio'
import type { TarifaProfesional } from '../../types/tarifaProfesional'
import type {
    PagoProfesional,
    ResultadoCalculoPagoProfesional,
} from '../../types/pagoProfesional'
import type { Profesional } from '../../types/profesional'
import type { HorarioLibre, Turno } from '../../types/turno'
import type { Usuario } from '../../types/usuario'
import type { AutorizacionEstudio, Estudio } from '../../types/estudio'
import type {
    CanceladosPorMes,
    ProfesionalTopPorDia,
    RespuestaEstadistica,
    TurnosPorDia,
    TurnosPorProfesional,
} from '../../types/estadistica'

export const usuariosFixture: Usuario[] = [
    { id: 1, email: 'admin@test.com', rol: 'ADMIN', activo: true },
    { id: 2, email: 'pro@test.com', rol: 'PROFESIONAL', activo: true },
    { id: 3, email: 'paciente@test.com', rol: 'PACIENTE', activo: false },
]

export const pacientesFixture: Paciente[] = [
    {
        id: 10,
        usuarioId: 3,
        nombre: 'Ana',
        apellido: 'Pérez',
        dni: '12345678',
        telefono: '123456789',
        fechaNacimiento: '1990-01-01',
        direccion: 'Calle 1',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        usuario: {
            id: 3,
            email: 'ana@test.com',
            rol: 'PACIENTE',
            activo: true,
        },
    },
    {
        id: 11,
        usuarioId: 4,
        nombre: 'Juan',
        apellido: 'Gómez',
        dni: '87654321',
        telefono: '987654321',
        fechaNacimiento: '1985-05-10',
        direccion: 'Calle 2',
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
        usuario: {
            id: 4,
            email: 'juan@test.com',
            rol: 'PACIENTE',
            activo: true,
        },
    },
]

const profesionalAgendaFixture = {
    id: 1,
    nombre: 'Ana',
    apellido: 'Lopez',
    matricula: 'MP-1234',
    especialidad: 'Kinesiologia',
}

export const espaciosFixture: Espacio[] = [
    {
        id: 1,
        nombre: 'Gimnasio Adelante',
        tipo: 'GIMNASIO',
        ubicacion: 'ADELANTE',
        activo: true,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
    },
    {
        id: 2,
        nombre: 'Consultorio Atras',
        tipo: 'CONSULTORIO',
        ubicacion: 'ATRAS',
        activo: false,
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
    },
]

export const asignacionesEspacioFixture: AsignacionEspacio[] = [
    {
        id: 1,
        profesionalId: 1,
        espacioId: 1,
        tipo: 'FIJA',
        diaSemana: 'LUNES',
        fecha: null,
        horaInicio: '09:00:00',
        horaFin: '12:00:00',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        profesional: { id: 1, nombre: 'Ana', apellido: 'Lopez' },
        espacio: {
            id: 1,
            nombre: 'Gimnasio Adelante',
            tipo: 'GIMNASIO',
            ubicacion: 'ADELANTE',
        },
    },
    {
        id: 2,
        profesionalId: 2,
        espacioId: 2,
        tipo: 'ESPECIFICA',
        diaSemana: null,
        fecha: '2030-01-10',
        horaInicio: '14:00:00',
        horaFin: '16:00:00',
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
        profesional: { id: 2, nombre: 'Carlos', apellido: 'Ruiz' },
        espacio: {
            id: 2,
            nombre: 'Consultorio Atras',
            tipo: 'CONSULTORIO',
            ubicacion: 'ATRAS',
        },
    },
]

export const tarifasProfesionalFixture: TarifaProfesional[] = [
    {
        id: 1,
        alcance: 'ESPECIALIDAD',
        especialidad: 'Kinesiologia',
        profesionalId: null,
        tipoEspacio: 'GIMNASIO',
        precioPorHora: '2000.00',
        fechaDesde: '2026-01-01',
        fechaHasta: null,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        profesional: null,
    },
    {
        id: 2,
        alcance: 'PROFESIONAL',
        especialidad: null,
        profesionalId: 1,
        tipoEspacio: 'CONSULTORIO',
        precioPorHora: '1500.00',
        fechaDesde: '2026-01-01',
        fechaHasta: null,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        profesional: {
            id: 1,
            nombre: 'Ana',
            apellido: 'Lopez',
            especialidad: 'Kinesiologia',
            matricula: 'MP-1234',
        },
    },
    {
        id: 3,
        alcance: 'ESPECIALIDAD',
        especialidad: 'Kinesiologia',
        profesionalId: null,
        tipoEspacio: 'CONSULTORIO',
        precioPorHora: '1200.00',
        fechaDesde: '2025-01-01',
        fechaHasta: '2025-12-31',
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        profesional: null,
    },
]

export const pagosProfesionalFixture: PagoProfesional[] = [
    {
        id: 1,
        profesionalId: 1,
        periodo: '2026-03',
        tipoEspacio: 'GIMNASIO',
        horasCalculadas: '20.00',
        montoCalculado: '40000.00',
        montoConfirmado: '36000.00',
        comentario: 'Desconté 2h por enfermedad 12/03',
        estado: 'PAGADO',
        fechaPago: '2026-03-31',
        confirmadoPorUsuarioId: 1,
        createdAt: '2026-03-31T00:00:00Z',
        updatedAt: '2026-03-31T00:00:00Z',
        profesional: {
            id: 1,
            nombre: 'Ana',
            apellido: 'Lopez',
            especialidad: 'Kinesiologia',
            matricula: 'MP-1234',
        },
        confirmadoPor: { id: 1, email: 'admin@test.com' },
    },
    {
        id: 2,
        profesionalId: 1,
        periodo: '2026-03',
        tipoEspacio: 'CONSULTORIO',
        horasCalculadas: '10.00',
        montoCalculado: '15000.00',
        montoConfirmado: '15000.00',
        comentario: null,
        estado: 'PAGADO',
        fechaPago: '2026-03-31',
        confirmadoPorUsuarioId: 1,
        createdAt: '2026-03-31T00:00:00Z',
        updatedAt: '2026-03-31T00:00:00Z',
        profesional: {
            id: 1,
            nombre: 'Ana',
            apellido: 'Lopez',
            especialidad: 'Kinesiologia',
            matricula: 'MP-1234',
        },
        confirmadoPor: { id: 1, email: 'admin@test.com' },
    },
]

export const calculoPagoProfesionalFixture: ResultadoCalculoPagoProfesional = {
    profesionalId: 1,
    periodo: '2026-03',
    items: [
        {
            tipoEspacio: 'GIMNASIO',
            horasCalculadas: '20.00',
            montoCalculado: '40000.00',
            tarifaAplicada: {
                id: 1,
                alcance: 'ESPECIALIDAD',
                precioPorHora: '2000.00',
                fechaDesde: '2026-01-01',
                fechaHasta: null,
            },
            tarifasAplicadas: [
                {
                    id: 1,
                    alcance: 'ESPECIALIDAD',
                    precioPorHora: '2000.00',
                    fechaDesde: '2026-01-01',
                    fechaHasta: null,
                },
            ],
            detalle: [
                {
                    asignacionId: 1,
                    tipo: 'FIJA',
                    diaSemana: 'LUNES',
                    fecha: '2026-03-02',
                    horaInicio: '09:00',
                    horaFin: '12:00',
                    horas: '3.00',
                    monto: '6000.00',
                    tarifaId: 1,
                },
            ],
            observaciones: [],
        },
        {
            tipoEspacio: 'CONSULTORIO',
            horasCalculadas: '10.00',
            montoCalculado: '15000.00',
            tarifaAplicada: {
                id: 2,
                alcance: 'PROFESIONAL',
                precioPorHora: '1500.00',
                fechaDesde: '2026-01-01',
                fechaHasta: null,
            },
            tarifasAplicadas: [
                {
                    id: 2,
                    alcance: 'PROFESIONAL',
                    precioPorHora: '1500.00',
                    fechaDesde: '2026-01-01',
                    fechaHasta: null,
                },
            ],
            detalle: [],
            observaciones: [],
        },
    ],
}

export const calculoPagoProfesionalSinTarifaFixture: ResultadoCalculoPagoProfesional =
    {
        profesionalId: 2,
        periodo: '2026-03',
        items: [
            {
                tipoEspacio: 'GIMNASIO',
                horasCalculadas: '8.00',
                montoCalculado: null,
                tarifaAplicada: null,
                tarifasAplicadas: [],
                detalle: [
                    {
                        asignacionId: 5,
                        tipo: 'ESPECIFICA',
                        diaSemana: null,
                        fecha: '2026-03-10',
                        horaInicio: '09:00',
                        horaFin: '17:00',
                        horas: '8.00',
                        monto: null,
                        tarifaId: null,
                    },
                ],
                observaciones: ['SIN_TARIFA'],
            },
        ],
    }

export const agendasFixture: Agenda[] = [
    {
        id: 1,
        profesionalId: 1,
        diaSemana: 'LUNES',
        horaInicio: '09:00:00',
        horaFin: '13:00:00',
        duracionTurno: 30,
        activo: true,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        profesional: profesionalAgendaFixture,
    },
    {
        id: 2,
        profesionalId: 1,
        diaSemana: 'MIERCOLES',
        horaInicio: '14:00:00',
        horaFin: '18:00:00',
        duracionTurno: 45,
        activo: false,
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
        profesional: profesionalAgendaFixture,
    },
]

// Vista completa (ADMIN). usuarioId 2 (pro@test.com) queda sin perfil a
// propósito, para el select de CrearProfesionalPage.
export const profesionalesFixture: Profesional[] = [
    {
        id: 1,
        usuarioId: 20,
        nombre: 'Ana',
        apellido: 'Lopez',
        dni: '30111222',
        telefono: '1144445555',
        matricula: 'MP-1234',
        especialidad: 'Kinesiologia',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        usuario: {
            id: 20,
            email: 'ana.lopez@test.com',
            rol: 'PROFESIONAL',
            activo: true,
        },
    },
    {
        id: 2,
        usuarioId: 21,
        nombre: 'Carlos',
        apellido: 'Ruiz',
        dni: '28999888',
        telefono: '1166667777',
        matricula: 'MP-5678',
        especialidad: 'Cardiologia',
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
        usuario: {
            id: 21,
            email: 'carlos.ruiz@test.com',
            rol: 'PROFESIONAL',
            activo: true,
        },
    },
]

// Vista reducida que reciben PACIENTE y PROFESIONAL.
export const profesionalesResumenFixture: Profesional[] =
    profesionalesFixture.map(({ id, nombre, apellido, especialidad }) => ({
        id,
        nombre,
        apellido,
        especialidad,
    }))

export const turnosFixture: Turno[] = [
    {
        id: 1,
        pacienteId: 10,
        profesionalId: 1,
        agendaId: 1,
        fecha: '2030-01-07',
        hora: '09:00:00',
        estado: 'PENDIENTE',
        motivo: 'Dolor de espalda',
        observaciones: 'Traer resonancia',
        paciente: pacientesFixture[0],
        profesional: profesionalesResumenFixture[0],
    },
    {
        id: 2,
        pacienteId: 11,
        profesionalId: 2,
        agendaId: 3,
        fecha: '2030-01-08',
        hora: '15:30:00',
        estado: 'COMPLETADO',
        motivo: 'Control anual',
        observaciones: null,
        paciente: pacientesFixture[1],
        profesional: profesionalesResumenFixture[1],
    },
]

export const horariosLibresFixture: HorarioLibre[] = [
    { agendaId: 1, hora: '09:30' },
    { agendaId: 1, hora: '10:00' },
]

export const autorizacionesFixture: AutorizacionEstudio[] = [
    {
        id: 1,
        estudioId: 2,
        profesionalId: 1,
        fechaAutorizacion: '2026-03-06',
        fechaVencimiento: '2026-09-06',
        estado: 'DISPONIBLE',
        estudio: { id: 2, tipo: 'Radiografía de tórax' },
        profesional: {
            id: 1,
            nombre: 'Ana',
            apellido: 'Lopez',
            especialidad: 'Kinesiologia',
        },
    },
    {
        id: 2,
        estudioId: 1,
        profesionalId: 2,
        fechaAutorizacion: '2026-01-15',
        fechaVencimiento: '2026-07-15',
        estado: 'VENCIDO',
        estudio: { id: 1, tipo: 'Hemograma completo' },
        profesional: {
            id: 2,
            nombre: 'Carlos',
            apellido: 'Ruiz',
            especialidad: 'Cardiologia',
        },
    },
]

export const estudiosFixture: Estudio[] = [
    {
        id: 1,
        pacienteId: 10,
        tipo: 'Hemograma completo',
        fecha: '2026-02-10',
        descripcion: 'Control de rutina',
        archivoURL: null,
        createdAt: '2026-02-10T08:00:00Z',
        updatedAt: '2026-02-10T08:00:00Z',
        paciente: pacientesFixture[0],
        autorizaciones: [],
    },
    {
        id: 2,
        pacienteId: 11,
        tipo: 'Radiografía de tórax',
        fecha: '2026-03-05',
        descripcion: 'Seguimiento post operatorio',
        archivoURL: 'https://archivos.test.com/estudios/2.pdf',
        createdAt: '2026-03-05T10:00:00Z',
        updatedAt: '2026-03-05T10:00:00Z',
        paciente: pacientesFixture[1],
        autorizaciones: [
            {
                id: 1,
                estudioId: 2,
                profesionalId: 1,
                fechaAutorizacion: '2026-03-06',
                fechaVencimiento: '2026-09-06',
                estado: 'DISPONIBLE',
                profesional: {
                    id: 1,
                    nombre: 'Ana',
                    apellido: 'Lopez',
                    especialidad: 'Kinesiologia',
                },
            },
        ],
    },
]

// Estadísticas: semana del lunes 14 al domingo 20 de diciembre de 2026.
export const canceladosPorMesFixture: RespuestaEstadistica<CanceladosPorMes> = {
    desde: '2026-01-01',
    hasta: '2026-12-31',
    datos: [
        { mes: '2026-01', cantidad: 2 },
        { mes: '2026-02', cantidad: 0 },
        { mes: '2026-03', cantidad: 1 },
        { mes: '2026-04', cantidad: 4 },
        { mes: '2026-05', cantidad: 3 },
        { mes: '2026-06', cantidad: 0 },
        { mes: '2026-07', cantidad: 2 },
        { mes: '2026-08', cantidad: 5 },
        { mes: '2026-09', cantidad: 1 },
        { mes: '2026-10', cantidad: 0 },
        { mes: '2026-11', cantidad: 3 },
        { mes: '2026-12', cantidad: 6 },
    ],
}

export const turnosPorDiaSemanaFixture: RespuestaEstadistica<TurnosPorDia> = {
    desde: '2026-12-14',
    hasta: '2026-12-20',
    datos: [
        { fecha: '2026-12-14', cantidad: 5 },
        { fecha: '2026-12-15', cantidad: 3 },
        { fecha: '2026-12-16', cantidad: 0 },
        { fecha: '2026-12-17', cantidad: 7 },
        { fecha: '2026-12-18', cantidad: 2 },
        { fecha: '2026-12-19', cantidad: 1 },
        { fecha: '2026-12-20', cantidad: 0 },
    ],
}

export const turnosPorDiaMesFixture: RespuestaEstadistica<TurnosPorDia> = {
    desde: '2026-12-01',
    hasta: '2026-12-31',
    datos: Array.from({ length: 31 }, (_, indice) => ({
        fecha: `2026-12-${String(indice + 1).padStart(2, '0')}`,
        cantidad: indice % 4,
    })),
}

export const profesionalTopPorDiaFixture: RespuestaEstadistica<ProfesionalTopPorDia> =
    {
        desde: '2026-12-14',
        hasta: '2026-12-20',
        datos: [
            {
                fecha: '2026-12-14',
                cantidad: 3,
                profesional: { id: 1, nombre: 'Ana', apellido: 'Lopez' },
            },
            {
                fecha: '2026-12-15',
                cantidad: 2,
                profesional: { id: 2, nombre: 'Juan', apellido: 'Garcia' },
            },
            { fecha: '2026-12-16', cantidad: 0, profesional: null },
            {
                fecha: '2026-12-17',
                cantidad: 4,
                profesional: { id: 1, nombre: 'Ana', apellido: 'Lopez' },
            },
            {
                fecha: '2026-12-18',
                cantidad: 1,
                profesional: { id: 2, nombre: 'Juan', apellido: 'Garcia' },
            },
            {
                fecha: '2026-12-19',
                cantidad: 1,
                profesional: { id: 1, nombre: 'Ana', apellido: 'Lopez' },
            },
            { fecha: '2026-12-20', cantidad: 0, profesional: null },
        ],
    }

export const turnosPorProfesionalFixture: RespuestaEstadistica<TurnosPorProfesional> =
    {
        desde: '2026-12-01',
        hasta: '2026-12-31',
        datos: [
            {
                profesional: { id: 1, nombre: 'Ana', apellido: 'Lopez' },
                cantidad: 12,
            },
            {
                profesional: { id: 2, nombre: 'Juan', apellido: 'Garcia' },
                cantidad: 8,
            },
        ],
    }
