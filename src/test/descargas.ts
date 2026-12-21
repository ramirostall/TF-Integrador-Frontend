import { onTestFinished, vi } from 'vitest'

export interface Descarga {
    nombreArchivo: string
    tipo: string
    contenido: string
}

/**
 * Intercepta las descargas que arma `exportarCsv` (Blob + <a download>).
 * jsdom no implementa `URL.createObjectURL` ni navega al hacer click, así que
 * se reemplazan para guardar el archivo generado y poder leerlo en el test.
 * Todo se restaura solo al terminar el test.
 */
export function capturarDescargas() {
    const blobs = new Map<string, Blob>()
    const pendientes: { nombreArchivo: string; blob: Blob }[] = []
    let contador = 0

    const originales = {
        createObjectURL: URL.createObjectURL,
        revokeObjectURL: URL.revokeObjectURL,
    }

    URL.createObjectURL = vi.fn((blob: Blob) => {
        const url = `blob:descarga-${++contador}`
        blobs.set(url, blob)
        return url
    })
    URL.revokeObjectURL = vi.fn()

    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')

    onTestFinished(() => {
        URL.createObjectURL = originales.createObjectURL
        URL.revokeObjectURL = originales.revokeObjectURL
        click.mockRestore()
    })

    click.mockImplementation(function (this: HTMLAnchorElement) {
        const blob = blobs.get(this.getAttribute('href') ?? '')
        if (blob) {
            pendientes.push({ nombreArchivo: this.download, blob })
        }
    })

    return {
        /** Cantidad de archivos descargados hasta el momento. */
        cantidad: () => pendientes.length,
        /** Lee el último archivo descargado. */
        async ultima(): Promise<Descarga> {
            const ultima = pendientes.at(-1)
            if (!ultima) {
                throw new Error('No se descargó ningún archivo')
            }
            return {
                nombreArchivo: ultima.nombreArchivo,
                tipo: ultima.blob.type,
                // Blob.text() descarta el BOM; se decodifica a mano para
                // poder verificar que el archivo lo incluye.
                contenido: new TextDecoder('utf-8', { ignoreBOM: true }).decode(
                    await ultima.blob.arrayBuffer(),
                ),
            }
        },
    }
}

/** Separa el CSV en filas y celdas (sin BOM ni comillas). */
export function leerCsv(contenido: string): string[][] {
    return contenido
        .replace(/^\uFEFF/, '')
        .split('\r\n')
        .map((linea) =>
            linea
                .split(';')
                .map((celda) =>
                    celda.replace(/^"|"$/g, '').replace(/""/g, '"'),
                ),
        )
}
