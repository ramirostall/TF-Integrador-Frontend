import {
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
    type Ref,
} from 'react'

const SCRIPT_URL =
    'https://www.google.com/recaptcha/api.js?render=explicit&hl=es'

// Ancho fijo del widget normal; si no entra, se usa el compacto (164px).
const ANCHO_WIDGET_NORMAL = 304

let cargaScript: Promise<void> | null = null

// Carga el script de Google una sola vez para toda la aplicación.
function cargarScriptRecaptcha(): Promise<void> {
    if (!cargaScript) {
        cargaScript = new Promise<void>((resolve, reject) => {
            const script = document.createElement('script')
            script.src = SCRIPT_URL
            script.async = true
            script.defer = true
            script.onload = () => {
                if (!window.grecaptcha) {
                    reject(new Error('reCAPTCHA no disponible'))
                    return
                }

                window.grecaptcha.ready(() => resolve())
            }
            script.onerror = () => {
                cargaScript = null
                script.remove()
                reject(new Error('No se pudo cargar reCAPTCHA'))
            }

            document.head.appendChild(script)
        })
    }

    return cargaScript
}

export interface RecaptchaHandle {
    reset: () => void
}

interface RecaptchaProps {
    onChange: (token: string | null) => void
    ref?: Ref<RecaptchaHandle>
}

/**
 * Widget de Google reCAPTCHA v2 (casilla "No soy un robot").
 * Llama a `onChange` con el token cuando el usuario lo resuelve
 * y con `null` cuando el token expira o se resetea.
 */
export function Recaptcha({ onChange, ref }: RecaptchaProps) {
    const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as
        string | undefined
    const contenedorRef = useRef<HTMLDivElement>(null)
    const widgetIdRef = useRef<number | null>(null)
    const onChangeRef = useRef(onChange)
    const [errorCarga, setErrorCarga] = useState('')

    useEffect(() => {
        onChangeRef.current = onChange
    }, [onChange])

    useImperativeHandle(ref, () => ({
        reset() {
            if (widgetIdRef.current !== null) {
                window.grecaptcha?.reset(widgetIdRef.current)
            }

            onChangeRef.current(null)
        },
    }))

    useEffect(() => {
        if (!siteKey) {
            return
        }

        let cancelado = false

        cargarScriptRecaptcha()
            .then(() => {
                if (
                    cancelado ||
                    !contenedorRef.current ||
                    widgetIdRef.current !== null ||
                    !window.grecaptcha
                ) {
                    return
                }

                widgetIdRef.current = window.grecaptcha.render(
                    contenedorRef.current,
                    {
                        sitekey: siteKey,
                        size:
                            contenedorRef.current.clientWidth <
                            ANCHO_WIDGET_NORMAL
                                ? 'compact'
                                : 'normal',
                        callback: (token) => onChangeRef.current(token),
                        'expired-callback': () => onChangeRef.current(null),
                        'error-callback': () => onChangeRef.current(null),
                    },
                )
            })
            .catch(() => {
                if (!cancelado) {
                    setErrorCarga(
                        'No se pudo cargar el reCAPTCHA. Revisá tu conexión y recargá la página.',
                    )
                }
            })

        return () => {
            cancelado = true
        }
    }, [siteKey])

    if (!siteKey) {
        return (
            <p role="alert" className="mensaje-error">
                Falta configurar VITE_RECAPTCHA_SITE_KEY.
            </p>
        )
    }

    return (
        <div>
            <div ref={contenedorRef} />
            {errorCarga && (
                <p role="alert" className="mensaje-error">
                    {errorCarga}
                </p>
            )}
        </div>
    )
}
