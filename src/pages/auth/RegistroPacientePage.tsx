import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Recaptcha, type RecaptchaHandle } from '../../components/Recaptcha'
import { registrarPaciente } from '../../services/pacienteService'
import { obtenerMensajeError } from '../../utils/errores'

interface FormularioRegistro {
    email: string
    password: string
    nombre: string
    apellido: string
    dni: string
    telefono: string
    fechaNacimiento: string
    direccion: string
}

const formularioInicial: FormularioRegistro = {
    email: '',
    password: '',
    nombre: '',
    apellido: '',
    dni: '',
    telefono: '',
    fechaNacimiento: '',
    direccion: '',
}

export function RegistroPacientePage() {
    const [formulario, setFormulario] =
        useState<FormularioRegistro>(formularioInicial)
    const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null)
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(false)
    const [emailRegistrado, setEmailRegistrado] = useState('')

    const recaptchaRef = useRef<RecaptchaHandle>(null)

    function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
        const { name, value } = event.target

        setFormulario((actual) => ({ ...actual, [name]: value }))
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        if (!recaptchaToken) {
            setError('Completá el reCAPTCHA')
            return
        }

        setCargando(true)

        try {
            await registrarPaciente({ ...formulario, recaptchaToken })
            setEmailRegistrado(formulario.email.trim())
        } catch (error) {
            // Cada token de reCAPTCHA sirve una sola vez.
            recaptchaRef.current?.reset()
            setRecaptchaToken(null)
            setError(
                obtenerMensajeError(
                    error,
                    'No se pudo registrar la cuenta. Verificá los datos.',
                ),
            )
        } finally {
            setCargando(false)
        }
    }

    if (emailRegistrado) {
        return (
            <main>
                <h1>Registro de paciente</h1>

                <p className="mensaje-exito">
                    ¡Tu cuenta fue creada! Te enviamos un email a{' '}
                    <strong>{emailRegistrado}</strong> con un enlace para
                    confirmar tu dirección.
                </p>

                <p>
                    Hasta que confirmes el email no vas a poder iniciar sesión.
                    Si no lo ves, revisá la carpeta de spam.
                </p>

                <p>
                    <Link to="/login">Ir a iniciar sesión</Link>
                </p>
            </main>
        )
    }

    return (
        <main>
            <h1>Registro de paciente</h1>

            <form onSubmit={handleSubmit}>
                <label>
                    Email
                    <input
                        name="email"
                        type="email"
                        value={formulario.email}
                        onChange={handleChange}
                        required
                    />
                </label>

                <label>
                    Contraseña
                    <input
                        name="password"
                        type="password"
                        value={formulario.password}
                        onChange={handleChange}
                        minLength={8}
                        maxLength={72}
                        required
                    />
                </label>

                <label>
                    Nombre
                    <input
                        name="nombre"
                        value={formulario.nombre}
                        onChange={handleChange}
                        minLength={2}
                        maxLength={100}
                        required
                    />
                </label>

                <label>
                    Apellido
                    <input
                        name="apellido"
                        value={formulario.apellido}
                        onChange={handleChange}
                        minLength={2}
                        maxLength={100}
                        required
                    />
                </label>

                <label>
                    DNI
                    <input
                        name="dni"
                        value={formulario.dni}
                        onChange={handleChange}
                        inputMode="numeric"
                        pattern="[0-9]{7,8}"
                        maxLength={8}
                        required
                    />
                </label>

                <label>
                    Teléfono
                    <input
                        name="telefono"
                        type="tel"
                        value={formulario.telefono}
                        onChange={handleChange}
                        pattern="[+]?[0-9]{6,25}"
                        maxLength={26}
                        required
                    />
                </label>

                <label>
                    Fecha de nacimiento
                    <input
                        name="fechaNacimiento"
                        type="date"
                        value={formulario.fechaNacimiento}
                        onChange={handleChange}
                        max={new Date().toISOString().slice(0, 10)}
                        required
                    />
                </label>

                <label>
                    Dirección
                    <input
                        name="direccion"
                        value={formulario.direccion}
                        onChange={handleChange}
                        minLength={3}
                        maxLength={150}
                        required
                    />
                </label>

                <Recaptcha ref={recaptchaRef} onChange={setRecaptchaToken} />

                {error && (
                    <p role="alert" className="mensaje-error">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={cargando}>
                    {cargando ? 'Registrando...' : 'Crear cuenta'}
                </button>
            </form>

            <p>
                ¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link>
            </p>
        </main>
    )
}
