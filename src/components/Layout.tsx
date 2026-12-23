import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { cerrarSesion, obtenerUsuarioGuardado } from '../services/authService'

export function Layout() {
    const navigate = useNavigate()
    const usuario = obtenerUsuarioGuardado()
    // Solo afecta a pantallas chicas: en escritorio el menú siempre se ve.
    const [menuAbierto, setMenuAbierto] = useState(false)

    function handleCerrarSesion() {
        cerrarSesion()
        navigate('/login')
    }

    return (
        <>
            <header className="site-header">
                <nav>
                    <button
                        type="button"
                        className="menu-boton"
                        aria-expanded={menuAbierto}
                        aria-controls="menu-principal"
                        onClick={() => setMenuAbierto((abierto) => !abierto)}
                    >
                        {menuAbierto ? 'Cerrar menú' : 'Menú'}
                    </button>

                    {/* Al elegir un enlace, el click burbujea hasta acá y cierra el menú */}
                    <div
                        id="menu-principal"
                        className={
                            menuAbierto
                                ? 'menu-enlaces menu-abierto'
                                : 'menu-enlaces'
                        }
                        onClick={() => setMenuAbierto(false)}
                    >
                        <Link to="/">Inicio</Link>

                        {usuario?.rol === 'PACIENTE' && (
                            <Link to="/perfil">Mi perfil</Link>
                        )}

                        <Link to="/mi-cuenta">Mi cuenta</Link>

                        <Link to="/estudios">
                            {usuario?.rol === 'PACIENTE'
                                ? 'Mis Estudios'
                                : 'Estudios'}
                        </Link>
                        <Link to="/agendas">Agendas</Link>
                        {(usuario?.rol === 'ADMIN' ||
                            usuario?.rol === 'PROFESIONAL') && (
                            <>
                                <Link to="/espacios">Espacios</Link>
                                <Link to="/asignaciones-espacio">
                                    Asignaciones
                                </Link>
                            </>
                        )}
                        {(usuario?.rol === 'ADMIN' ||
                            usuario?.rol === 'PROFESIONAL') && (
                            <>
                                <Link to="/tarifas-profesional">Tarifas</Link>
                                <Link to="/pagos-profesional">Pagos</Link>
                            </>
                        )}
                        <Link to="/profesionales">Profesionales</Link>
                        <Link to="/turnos">Turnos</Link>

                        {/* Enlace al módulo de autorizaciones */}
                        {(usuario?.rol === 'ADMIN' ||
                            usuario?.rol === 'PROFESIONAL' ||
                            usuario?.rol === 'PACIENTE') && (
                            <Link to="/autorizaciones">
                                {usuario?.rol === 'PACIENTE'
                                    ? 'Mis Autorizaciones'
                                    : 'Autorizaciones'}
                            </Link>
                        )}

                        {usuario?.rol === 'ADMIN' && (
                            <>
                                <Link to="/usuarios">Usuarios</Link>
                                <Link to="/pacientes">Pacientes</Link>
                            </>
                        )}

                        <button type="button" onClick={handleCerrarSesion}>
                            Cerrar sesión
                        </button>
                    </div>
                </nav>
            </header>

            <Outlet />
        </>
    )
}
