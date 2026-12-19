import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { createElement } from 'react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { server } from './test/mocks/server'

vi.stubEnv('VITE_API_URL', 'http://localhost:3000/api')

// En jsdom no se puede cargar el script de Google: se reemplaza el widget
// por un botón que entrega un token de prueba.
vi.mock('./components/Recaptcha', () => ({
    Recaptcha: ({ onChange }: { onChange: (token: string | null) => void }) =>
        createElement(
            'button',
            { type: 'button', onClick: () => onChange('token-prueba') },
            'Resolver captcha',
        ),
}))

beforeAll(() => {
    server.listen()
})

afterEach(() => {
    server.resetHandlers()
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
})

afterAll(() => {
    server.close()
})

Object.defineProperty(window, 'scrollTo', {
    value: vi.fn(),
    writable: true,
})

if (!window.confirm) {
    window.confirm = vi.fn()
}

// jsdom no trae ResizeObserver y el ResponsiveContainer de Recharts lo usa.
if (typeof window.ResizeObserver === 'undefined') {
    class ResizeObserverMock {
        observe() {}
        unobserve() {}
        disconnect() {}
    }
    window.ResizeObserver =
        ResizeObserverMock as unknown as typeof ResizeObserver
}
