// Los colores salen de variables CSS (index.css, .estadisticas) para que el
// modo oscuro use sus propios tonos.
export const COLOR_SERIE = 'var(--serie-1)'

// Orden fijo de la paleta categórica: nunca se cicla. Si hay más profesionales
// que colores, los que sobran se agrupan en "Otros".
export const COLORES_CATEGORICOS = [
    'var(--serie-1)',
    'var(--serie-2)',
    'var(--serie-3)',
    'var(--serie-4)',
    'var(--serie-5)',
    'var(--serie-6)',
    'var(--serie-7)',
    'var(--serie-8)',
]

export const COLOR_OTROS = 'var(--serie-otros)'

export const ALTO_GRAFICO = 260

// ResponsiveContainer arranca con este tamaño hasta medir el contenedor.
export const DIMENSION_INICIAL = { width: 480, height: ALTO_GRAFICO }

export const TICK_EJE = { fill: 'var(--text)', fontSize: 13 }

export const ESTILO_TOOLTIP = {
    background: 'var(--bg)',
    border: '1px solid var(--border)',
    borderRadius: 6,
    color: 'var(--text-h)',
}

export const ESTILO_ETIQUETA_TOOLTIP = {
    color: 'var(--text-h)',
    fontWeight: 600,
}

export function todoEnCero(datos: { cantidad: number }[]): boolean {
    return datos.every((dato) => dato.cantidad === 0)
}
