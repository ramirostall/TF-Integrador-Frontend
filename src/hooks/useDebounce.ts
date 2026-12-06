import { useEffect, useState } from 'react'

export const DEMORA_BUSQUEDA_MS = 300

/**
 * Devuelve `valor` recién cuando dejó de cambiar durante `demoraMs`.
 * Se usa en los buscadores para no consultar al backend en cada tecla.
 */
export function useDebounce<T>(valor: T, demoraMs = DEMORA_BUSQUEDA_MS): T {
    const [valorDebounced, setValorDebounced] = useState(valor)

    useEffect(() => {
        const temporizador = window.setTimeout(() => {
            setValorDebounced(valor)
        }, demoraMs)

        return () => window.clearTimeout(temporizador)
    }, [valor, demoraMs])

    return valorDebounced
}
