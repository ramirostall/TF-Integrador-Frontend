import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { verificarEmail } from '../../services/authService'
import { obtenerMensajeError } from '../../utils/errores'

type Estado = 'verificando' | 'exito' | 'error'

const MENSAJE_ENLACE_INVALIDO =
    'El enlace de verificación es inválido o expiró.'

export function VerificarEmailPage() {
    const [searchParams] = useSearchParams()
    const token = searchParams.get('token')?.trim() ?? ''

    const [estado, setEstado] = useState<Estado>(
        token ? 'verificando' : 'error',
    )
    const [mensaje, setMensaje] = useState(token ? '' : MENSAJE_ENLACE_INVALIDO)

    // El token es de un solo uso: en desarrollo, StrictMode ejecuta el efecto
    // dos veces y el segundo pedido fallaría.
    const pedidoEnviado = useRef(false)

    useEffect(() => {
        if (!token || pedidoEnviado.current) {
            return
        }

        pedidoEnviado.current = true

        verificarEmail(token)
            .then((respuesta) => {
                setEstado('exito')
                setMensaje(respuesta.mensaje)
            })
            .catch((error: unknown) => {
                setEstado('error')
                setMensaje(obtenerMensajeError(error, MENSAJE_ENLACE_INVALIDO))
            })
    }, [token])

    return (
        <main>
            <h1>Verificación de email</h1>

            {estado === 'verificando' && <p>Verificando tu email...</p>}

            {estado === 'exito' && (
                <>
                    <p className="mensaje-exito">{mensaje}</p>

                    <p>
                        <Link to="/login">Iniciar sesión</Link>
                    </p>
                </>
            )}

            {estado === 'error' && (
                <>
                    <p role="alert" className="mensaje-error">
                        {mensaje}
                    </p>

                    <p>
                        Si el enlace venció, podés{' '}
                        <Link to="/olvidar-password">
                            restablecer tu contraseña
                        </Link>{' '}
                        para activar tu cuenta.
                    </p>

                    <p>
                        <Link to="/login">Volver a iniciar sesión</Link>
                    </p>
                </>
            )}
        </main>
    )
}
