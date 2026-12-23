import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { iniciarSesionComo } from '../../test/sesion'
import { Layout } from '../Layout'

describe('Layout: menú desplegable', () => {
    beforeEach(() => {
        localStorage.clear()
        iniciarSesionComo('ADMIN')
        render(
            <MemoryRouter>
                <Routes>
                    <Route element={<Layout />}>
                        <Route path="*" element={<main>Contenido</main>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        )
    })

    it('se abre y se cierra con el botón', async () => {
        const boton = screen.getByRole('button', { name: 'Menú' })
        expect(boton).toHaveAttribute('aria-expanded', 'false')

        await userEvent.click(boton)
        expect(boton).toHaveAttribute('aria-expanded', 'true')
        expect(boton).toHaveTextContent('Cerrar menú')

        await userEvent.click(boton)
        expect(boton).toHaveAttribute('aria-expanded', 'false')
    })

    it('se cierra al elegir un enlace', async () => {
        const boton = screen.getByRole('button', { name: 'Menú' })
        await userEvent.click(boton)
        await userEvent.click(screen.getByRole('link', { name: 'Turnos' }))

        expect(boton).toHaveAttribute('aria-expanded', 'false')
    })
})
