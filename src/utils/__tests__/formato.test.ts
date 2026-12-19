import { describe, expect, it } from 'vitest'
import { formatearDiaCorto, formatearMes } from '../formato'

describe('formato', () => {
    it('formatearDiaCorto muestra el día de la semana y el número', () => {
        expect(formatearDiaCorto('2026-12-14')).toBe('lun 14')
        expect(formatearDiaCorto('2026-12-20')).toBe('dom 20')
        expect(formatearDiaCorto('2026-12-02')).toBe('mié 2')
    })

    it('formatearMes muestra el mes abreviado y el año', () => {
        expect(formatearMes('2026-12')).toBe('dic 2026')
        expect(formatearMes('2026-01')).toBe('ene 2026')
    })
})
