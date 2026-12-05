// Tipos mínimos de la API global de Google reCAPTCHA v2 (render explícito).
export interface OpcionesRecaptcha {
    sitekey: string
    callback?: (token: string) => void
    'expired-callback'?: () => void
    'error-callback'?: () => void
    theme?: 'light' | 'dark'
    size?: 'normal' | 'compact'
}

export interface Grecaptcha {
    ready: (callback: () => void) => void
    render: (contenedor: HTMLElement, opciones: OpcionesRecaptcha) => number
    reset: (widgetId?: number) => void
    getResponse: (widgetId?: number) => string
}

declare global {
    interface Window {
        grecaptcha?: Grecaptcha
    }
}
