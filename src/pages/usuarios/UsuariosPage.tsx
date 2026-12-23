import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    desactivarUsuario,
    listarUsuarios,
    reactivarUsuario,
} from '../../services/usuarioService'
import type { Usuario } from '../../types/usuario'
import { obtenerMensajeError } from '../../utils/errores'
import { exportarCsv } from '../../utils/exportar'
import { useDebounce } from '../../hooks/useDebounce'

const ELEMENTOS_POR_PAGINA = 10

export function UsuariosPage() {
    const [usuarios, setUsuarios] = useState<Usuario[]>([])
    const [error, setError] = useState('')
    const [mensaje, setMensaje] = useState('')
    const [procesandoId, setProcesandoId] = useState<number | null>(null)
    const [busqueda, setBusqueda] = useState('')
    // Término al que corresponde la lista mostrada; null hasta la primera respuesta.
    const [terminoCargado, setTerminoCargado] = useState<string | null>(null)
    const [paginaActual, setPaginaActual] = useState(1)

    // La búsqueda la resuelve el backend, recién cuando el usuario deja de tipear.
    const terminoDebounced = useDebounce(busqueda.trim())

    useEffect(() => {
        let vigente = true

        async function cargarUsuarios() {
            try {
                const datos = await listarUsuarios(
                    terminoDebounced || undefined,
                )
                if (vigente) {
                    setUsuarios(datos)
                    setError('')
                }
            } catch (error) {
                if (vigente) {
                    setError(
                        obtenerMensajeError(
                            error,
                            'No se pudieron cargar los usuarios.',
                        ),
                    )
                }
            } finally {
                if (vigente) setTerminoCargado(terminoDebounced)
            }
        }

        cargarUsuarios()

        return () => {
            vigente = false
        }
    }, [terminoDebounced])

    const cargando = terminoCargado === null
    const buscando = !cargando && busqueda.trim() !== terminoCargado

    const totalPaginas = Math.max(
        1,
        Math.ceil(usuarios.length / ELEMENTOS_POR_PAGINA),
    )

    const paginaSegura = Math.min(paginaActual, totalPaginas)

    const usuariosPaginados = useMemo(() => {
        const inicio = (paginaSegura - 1) * ELEMENTOS_POR_PAGINA
        const fin = inicio + ELEMENTOS_POR_PAGINA

        return usuarios.slice(inicio, fin)
    }, [usuarios, paginaSegura])

    async function handleCambiarEstado(usuario: Usuario) {
        setError('')
        setMensaje('')
        setProcesandoId(usuario.id)

        try {
            const actualizado = usuario.activo
                ? await desactivarUsuario(usuario.id)
                : await reactivarUsuario(usuario.id)

            setUsuarios((actuales) =>
                actuales.map((item) =>
                    item.id === actualizado.id ? actualizado : item,
                ),
            )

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
            setProcesandoId(null)
        }
    }

    return (
        <main>
            <h1>Usuarios</h1>

            <p>
                <Link to="/usuarios/nuevo">Crear usuario</Link>
            </p>

            {error && (
                <p role="alert" className="mensaje-error">
                    {error}
                </p>
            )}

            {mensaje && <p className="mensaje-exito">{mensaje}</p>}

            {!cargando && (
                <div className="barra-busqueda">
                    <input
                        type="search"
                        placeholder="Buscar por ID, email, rol o estado..."
                        value={busqueda}
                        onChange={(e) => {
                            setBusqueda(e.target.value)
                            setPaginaActual(1)
                        }}
                        aria-label="Buscar usuarios"
                    />
                    <button
                        type="button"
                        disabled={usuarios.length === 0}
                        onClick={() =>
                            exportarCsv('usuarios', usuarios, [
                                { titulo: 'ID', valor: (u) => u.id },
                                { titulo: 'Email', valor: (u) => u.email },
                                { titulo: 'Rol', valor: (u) => u.rol },
                                {
                                    titulo: 'Estado',
                                    valor: (u) =>
                                        u.activo ? 'Activo' : 'Inactivo',
                                },
                            ])
                        }
                    >
                        Exportar CSV
                    </button>
                    {buscando && <span aria-live="polite"> Buscando...</span>}
                </div>
            )}

            {cargando ? (
                <p>Cargando usuarios...</p>
            ) : usuarios.length === 0 ? (
                terminoCargado ? (
                    <p>No se encontraron usuarios para «{terminoCargado}».</p>
                ) : (
                    <p>No hay usuarios registrados.</p>
                )
            ) : (
                <>
                    <table className="tabla-tarjetas">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Email</th>
                                <th>Rol</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>
                            {usuariosPaginados.map((usuario) => (
                                <tr key={usuario.id}>
                                    <td data-etiqueta="ID">{usuario.id}</td>
                                    <td data-etiqueta="Email">
                                        {usuario.email}
                                    </td>
                                    <td data-etiqueta="Rol">{usuario.rol}</td>
                                    <td data-etiqueta="Estado">
                                        {usuario.activo ? 'Activo' : 'Inactivo'}
                                    </td>
                                    <td>
                                        <div className="acciones">
                                            <Link
                                                to={`/usuarios/${usuario.id}`}
                                            >
                                                Ver
                                            </Link>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleCambiarEstado(usuario)
                                                }
                                                disabled={
                                                    procesandoId === usuario.id
                                                }
                                            >
                                                {usuario.activo
                                                    ? 'Desactivar'
                                                    : 'Reactivar'}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            marginTop: '16px',
                            flexWrap: 'wrap',
                        }}
                    >
                        <p>
                            Mostrando{' '}
                            {(paginaSegura - 1) * ELEMENTOS_POR_PAGINA + 1} -{' '}
                            {Math.min(
                                paginaSegura * ELEMENTOS_POR_PAGINA,
                                usuarios.length,
                            )}{' '}
                            de {usuarios.length} resultados
                        </p>

                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                            }}
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    setPaginaActual((pagina) =>
                                        Math.max(1, pagina - 1),
                                    )
                                }
                                disabled={paginaSegura <= 1}
                            >
                                Anterior
                            </button>
                            <span>
                                Página {paginaSegura} de {totalPaginas}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setPaginaActual((pagina) =>
                                        Math.min(totalPaginas, pagina + 1),
                                    )
                                }
                                disabled={paginaSegura >= totalPaginas}
                            >
                                Siguiente
                            </button>
                        </div>
                    </div>
                </>
            )}
        </main>
    )
}
