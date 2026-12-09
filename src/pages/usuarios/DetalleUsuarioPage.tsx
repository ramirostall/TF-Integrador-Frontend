import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { obtenerUsuarioGuardado } from '../../services/authService'
import {
    desactivarUsuario,
    modificarUsuario,
    obtenerUsuarioPorId,
    reactivarUsuario,
} from '../../services/usuarioService'
import type { Usuario } from '../../types/usuario'
import { obtenerMensajeError } from '../../utils/errores'

export function DetalleUsuarioPage() {
    const { id } = useParams()
    const usuarioId = Number(id)

    const [usuario, setUsuario] = useState<Usuario | null>(null)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [passwordActual, setPasswordActual] = useState('')
    const [activo, setActivo] = useState(true)
    const [error, setError] = useState('')
    const [mensaje, setMensaje] = useState('')
    const [cargando, setCargando] = useState(true)
    const [guardando, setGuardando] = useState(false)
    const [procesando, setProcesando] = useState(false)

    useEffect(() => {
        async function cargarUsuario() {
            try {
                const datos = await obtenerUsuarioPorId(usuarioId)
                setUsuario(datos)
                setEmail(datos.email)
                setActivo(datos.activo)
            } catch (error) {
                setError(
                    obtenerMensajeError(error, 'No se pudo cargar el usuario.'),
                )
            } finally {
                setCargando(false)
            }
        }

        cargarUsuario()
    }, [usuarioId])

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!usuario) return

        setError('')
        setMensaje('')

        const cambiaEmail = email !== usuario.email

        if (esCuentaPropia && (cambiaEmail || password) && !passwordActual) {
            setError(
                'Ingresá tu contraseña actual para cambiar el email o la contraseña de tu cuenta.',
            )
            return
        }

        setGuardando(true)

        try {
            const actualizado = await modificarUsuario(usuario.id, {
                activo,
                ...(cambiaEmail ? { email } : {}),
                ...(password ? { password } : {}),
                ...(esCuentaPropia && passwordActual ? { passwordActual } : {}),
            })

            setUsuario(actualizado)
            setEmail(actualizado.email)
            setActivo(actualizado.activo)
            setPassword('')
            setPasswordActual('')
            setMensaje(
                cambiaEmail
                    ? `Usuario actualizado. Se envió un email a ${actualizado.email} para confirmar la nueva dirección: hasta confirmarla no va a poder iniciar sesión.`
                    : 'Usuario actualizado correctamente.',
            )
        } catch (error) {
            setError(
                obtenerMensajeError(error, 'No se pudo actualizar el usuario.'),
            )
        } finally {
            setGuardando(false)
        }
    }

    async function handleCambiarEstado() {
        if (!usuario) return

        setError('')
        setMensaje('')
        setProcesando(true)

        try {
            const actualizado = usuario.activo
                ? await desactivarUsuario(usuario.id)
                : await reactivarUsuario(usuario.id)

            setUsuario(actualizado)
            setActivo(actualizado.activo)
            setMensaje(
                actualizado.activo
                    ? 'Usuario reactivado correctamente.'
                    : 'Usuario desactivado correctamente.',
            )
        } catch (error) {
            setError(
                obtenerMensajeError(
                    error,
                    'No se pudo cambiar el estado del usuario.',
                ),
            )
        } finally {
            setProcesando(false)
        }
    }

    const esCuentaPropia = obtenerUsuarioGuardado()?.id === usuario?.id

    if (cargando) {
        return <p>Cargando usuario...</p>
    }

    if (!usuario) {
        return (
            <main>
                <p className="mensaje-error">{error}</p>
                <p>
                    <Link to="/usuarios">Volver a usuarios</Link>
                </p>
            </main>
        )
    }

    return (
        <main>
            <h1>Usuario {usuario.id}</h1>

            <form onSubmit={handleSubmit}>
                <label>
                    Email
                    <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />
                </label>

                <label>
                    Rol
                    <input value={usuario.rol} readOnly />
                </label>

                <label>
                    Nueva contraseña
                    <input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        minLength={8}
                        maxLength={72}
                        placeholder="Dejar vacío para no cambiarla"
                    />
                </label>

                {esCuentaPropia && (
                    <label>
                        Contraseña actual
                        <input
                            type="password"
                            value={passwordActual}
                            onChange={(event) =>
                                setPasswordActual(event.target.value)
                            }
                            autoComplete="current-password"
                            placeholder="Necesaria para cambiar tu email o contraseña"
                        />
                    </label>
                )}

                <label>
                    <span>
                        <input
                            type="checkbox"
                            checked={activo}
                            onChange={(event) =>
                                setActivo(event.target.checked)
                            }
                            disabled={esCuentaPropia}
                        />{' '}
                        Activo
                    </span>
                </label>

                {esCuentaPropia && <p>No podés desactivar tu propia cuenta.</p>}

                {error && (
                    <p role="alert" className="mensaje-error">
                        {error}
                    </p>
                )}

                {mensaje && <p className="mensaje-exito">{mensaje}</p>}

                <button type="submit" disabled={guardando}>
                    {guardando ? 'Guardando...' : 'Guardar cambios'}
                </button>
            </form>

            {!esCuentaPropia && (
                <p>
                    <button
                        type="button"
                        onClick={handleCambiarEstado}
                        disabled={procesando}
                    >
                        {usuario.activo ? 'Desactivar' : 'Reactivar'}
                    </button>
                </p>
            )}

            <p>
                <Link to="/usuarios">Volver a usuarios</Link>
            </p>
        </main>
    )
}
