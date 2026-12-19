// El back devuelve la hora como "HH:mm:ss"; en pantalla se muestra "HH:mm".
export function formatearHora(hora: string): string {
    return hora.slice(0, 5)
}

export function nombreCompleto(persona?: {
    nombre: string
    apellido: string
}): string {
    return persona ? `${persona.apellido}, ${persona.nombre}` : '-'
}

// Fecha local de hoy en formato YYYY-MM-DD (para el min de los inputs date).
export function fechaHoy(): string {
    const ahora = new Date()
    const mes = String(ahora.getMonth() + 1).padStart(2, '0')
    const dia = String(ahora.getDate()).padStart(2, '0')
    return `${ahora.getFullYear()}-${mes}-${dia}`
}

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES_CORTOS = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
]

// "2026-12-14" -> "lun 14". Se arma la fecha local para no correr el día por
// la zona horaria (new Date('YYYY-MM-DD') la toma como UTC).
export function formatearDiaCorto(fecha: string): string {
    const [anio, mes, dia] = fecha.split('-').map(Number)
    const diaSemana = new Date(anio, mes - 1, dia).getDay()
    return `${DIAS_CORTOS[diaSemana]} ${dia}`
}

// "2026-12" -> "dic 2026".
export function formatearMes(mes: string): string {
    const [anio, numeroMes] = mes.split('-').map(Number)
    return `${MESES_CORTOS[numeroMes - 1]} ${anio}`
}
