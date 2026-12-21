import { describe, expect, it } from 'vitest'
import { exportarCsv, generarCsv } from '../exportar'
import type { ColumnaCsv } from '../exportar'
import { capturarDescargas } from '../../test/descargas'

interface Fila {
    id: number
    nombre: string | null
    activo: boolean
}

const columnas: ColumnaCsv<Fila>[] = [
    { titulo: 'ID', valor: (f) => f.id },
    { titulo: 'Nombre', valor: (f) => f.nombre },
    { titulo: 'Activo', valor: (f) => f.activo },
]

describe('generarCsv', () => {
    it('arma encabezado y filas separadas por ; y CRLF', () => {
        const csv = generarCsv(
            [
                { id: 1, nombre: 'Ana', activo: true },
                { id: 2, nombre: 'Juan', activo: false },
            ],
            columnas,
        )

        expect(csv).toBe(
            [
                '"ID";"Nombre";"Activo"',
                '"1";"Ana";"true"',
                '"2";"Juan";"false"',
            ].join('\r\n'),
        )
    })

    it('devuelve solo el encabezado si no hay filas', () => {
        expect(generarCsv([], columnas)).toBe('"ID";"Nombre";"Activo"')
    })

    it('escapa comillas y deja intactos ; y saltos de línea dentro de la celda', () => {
        const csv = generarCsv(
            [{ id: 1, nombre: 'Ana "la jefa"; turno\nmañana', activo: true }],
            columnas,
        )

        expect(csv.split('\r\n')[1]).toBe(
            '"1";"Ana ""la jefa""; turno\nmañana";"true"',
        )
    })

    it('convierte null y undefined en celdas vacías', () => {
        const csv = generarCsv(
            [{ id: 1, nombre: null, activo: true }],
            [...columnas, { titulo: 'Extra', valor: () => undefined }],
        )

        expect(csv.split('\r\n')[1]).toBe('"1";"";"true";""')
    })
})

describe('exportarCsv', () => {
    it('descarga un .csv UTF-8 con BOM y libera la URL', async () => {
        const descargas = capturarDescargas()

        exportarCsv(
            'listado',
            [{ id: 1, nombre: 'Pérez', activo: true }],
            columnas,
        )

        const descarga = await descargas.ultima()
        expect(descarga.nombreArchivo).toBe('listado.csv')
        expect(descarga.tipo).toBe('text/csv;charset=utf-8')
        expect(descarga.contenido.startsWith('\uFEFF')).toBe(true)
        expect(descarga.contenido).toContain('"Pérez"')
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:descarga-1')
    })
})
