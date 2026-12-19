import { useEffect, useState } from 'react'
import type { RespuestaEstadistica } from '../types/estadistica'
import { obtenerMensajeError } from '../utils/errores'

interface Resultado<K, T> {
    clave: K
    datos: T[]
    error: string
}

// Pide una estadística y vuelve a pedirla cada vez que cambia `clave` (por
// ejemplo el período semana/mes). Mientras la respuesta guardada no sea la de
// la clave actual, se considera que está cargando.
export function useEstadistica<K extends string, T>(
    cargar: (clave: K) => Promise<RespuestaEstadistica<T>>,
    clave: K,
    mensajeError: string,
) {
    const [resultado, setResultado] = useState<Resultado<K, T> | null>(null)

    useEffect(() => {
        let vigente = true

        cargar(clave)
            .then((respuesta) => {
                if (vigente) {
                    setResultado({ clave, datos: respuesta.datos, error: '' })
                }
            })
            .catch((error: unknown) => {
                if (vigente) {
                    setResultado({
                        clave,
                        datos: [],
                        error: obtenerMensajeError(error, mensajeError),
                    })
                }
            })

        return () => {
            vigente = false
        }
    }, [cargar, clave, mensajeError])

    const actual = resultado && resultado.clave === clave ? resultado : null

    return {
        datos: actual ? actual.datos : [],
        error: actual ? actual.error : '',
        cargando: actual === null,
    }
}
