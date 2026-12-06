import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebounce } from '../useDebounce'

describe('useDebounce', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('devuelve el valor inicial de inmediato', () => {
        const { result } = renderHook(() => useDebounce('hola'))

        expect(result.current).toBe('hola')
    })

    it('actualiza el valor recién después de 300 ms sin cambios', () => {
        const { result, rerender } = renderHook(
            ({ valor }) => useDebounce(valor),
            { initialProps: { valor: '' } },
        )

        rerender({ valor: 'juan' })

        act(() => {
            vi.advanceTimersByTime(299)
        })
        expect(result.current).toBe('')

        act(() => {
            vi.advanceTimersByTime(1)
        })
        expect(result.current).toBe('juan')
    })

    it('solo se queda con el último de varios cambios rápidos', () => {
        const { result, rerender } = renderHook(
            ({ valor }) => useDebounce(valor),
            { initialProps: { valor: '' } },
        )

        for (const valor of ['j', 'ju', 'jua', 'juan']) {
            rerender({ valor })
            act(() => {
                vi.advanceTimersByTime(100)
            })
        }

        expect(result.current).toBe('')

        act(() => {
            vi.advanceTimersByTime(300)
        })
        expect(result.current).toBe('juan')
    })

    it('respeta una demora personalizada', () => {
        const { result, rerender } = renderHook(
            ({ valor }) => useDebounce(valor, 500),
            { initialProps: { valor: 'a' } },
        )

        rerender({ valor: 'b' })
        act(() => {
            vi.advanceTimersByTime(300)
        })
        expect(result.current).toBe('a')

        act(() => {
            vi.advanceTimersByTime(200)
        })
        expect(result.current).toBe('b')
    })
})
