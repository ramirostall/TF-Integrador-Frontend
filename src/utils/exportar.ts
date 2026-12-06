export interface ColumnaCsv<T> {
    titulo: string
    valor: (fila: T) => string | number | boolean | null | undefined
}

function escaparCelda(valor: unknown): string {
    return `"${String(valor ?? '').replace(/"/g, '""')}"`
}

export function generarCsv<T>(filas: T[], columnas: ColumnaCsv<T>[]): string {
    const lineas = [
        columnas.map((columna) => escaparCelda(columna.titulo)).join(';'),
        ...filas.map((fila) =>
            columnas
                .map((columna) => escaparCelda(columna.valor(fila)))
                .join(';'),
        ),
    ]
    return lineas.join('\r\n')
}

// BOM + ';' como separador para que Excel en español muestre bien acentos y columnas
export function exportarCsv<T>(
    nombreArchivo: string,
    filas: T[],
    columnas: ColumnaCsv<T>[],
) {
    const contenido = '﻿' + generarCsv(filas, columnas)
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `${nombreArchivo}.csv`
    enlace.click()
    URL.revokeObjectURL(url)
}
