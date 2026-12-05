import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Recaptcha, type RecaptchaHandle } from '../../components/Recaptcha'
import { iniciarSesion } from '../../services/authService'
import { obtenerMensajeError } from '../../utils/errores'

export function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null)
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(false)

    const recaptchaRef = useRef<RecaptchaHandle>(null)
    const navigate = useNavigate()

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        if (!recaptchaToken) {
            setError('Completá el reCAPTCHA')
            return
        }

        setCargando(true)

        try {
            const resultado = await iniciarSesion({
                email,
                password,
                recaptchaToken,
            })

            localStorage.setItem('token', resultado.token)
            localStorage.setItem('usuario', JSON.stringify(resultado.usuario))

            navigate('/')
        } catch (error) {
            // Cada token de reCAPTCHA sirve una sola vez.
            recaptchaRef.current?.reset()
            setRecaptchaToken(null)
            setError(
                obtenerMensajeError(
                    error,
                    'No se pudo iniciar sesión. Verificá tus credenciales.',
                ),
            )
        } finally {
            setCargando(false)
        }
    }

    return (
        <main>
            <h1>Iniciar sesión</h1>

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="email">Email</label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="password">Contraseña</label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                    />
                </div>

                <p>
                    <Link to="/olvidar-password">
                        ¿Olvidaste tu contraseña?
                    </Link>
                </p>

                <Recaptcha ref={recaptchaRef} onChange={setRecaptchaToken} />

                {error && (
                    <p role="alert" className="mensaje-error">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={cargando}>
                    {cargando ? 'Ingresando...' : 'Ingresar'}
                </button>
            </form>

            <p>
                ¿No tenés cuenta? <Link to="/registro">Registrate</Link>
            </p>
        </main>
    )
}
