import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { crearPacienteComoAdmin } from '../../services/pacienteService'
import type { CrearPacienteAdmin } from '../../types/paciente'
import { obtenerMensajeError } from '../../utils/errores'

const formularioInicial: CrearPacienteAdmin = {
    email: '',
    password: '',
    nombre: '',
    apellido: '',
    dni: '',
    telefono: '',
    fechaNacimiento: '',
    direccion: '',
}

/**
 * Alta de un paciente hecha por un ADMIN (por ejemplo, en recepción).
 * A diferencia del registro público no lleva reCAPTCHA: el backend exige el
 * token de ADMIN. El paciente igual tiene que confirmar su email.
 */
export function CrearPacientePage() {
    const [formulario, setFormulario] =
        useState<CrearPacienteAdmin>(formularioInicial)
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(false)

    const navigate = useNavigate()

    function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
        const { name, value } = event.target

        setFormulario((actual) => ({ ...actual, [name]: value }))
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setCargando(true)

        try {
            const creado = await crearPacienteComoAdmin(formulario)
            navigate(`/pacientes/${creado.id}`)
        } catch (error) {
            setError(
                obtenerMensajeError(error, 'No se pudo crear el paciente.'),
            )
        } finally {
            setCargando(false)
        }
    }

    return (
        <main>
            <h1>Crear paciente</h1>

            <p>
                Se crea la cuenta del paciente junto con su perfil. El paciente
                recibirá un email para confirmar su dirección y no podrá iniciar
                sesión hasta hacerlo.
            </p>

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
                    Contraseña inicial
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

                {error && (
                    <p role="alert" className="mensaje-error">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={cargando}>
                    {cargando ? 'Creando...' : 'Crear paciente'}
                </button>
            </form>

            <p>
                <Link to="/pacientes">Volver a pacientes</Link>
            </p>
        </main>
    )
}
