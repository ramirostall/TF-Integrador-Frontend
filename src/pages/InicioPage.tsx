import { Link } from 'react-router-dom'
import { PanelEstadisticas } from '../components/estadisticas/PanelEstadisticas'
import { obtenerUsuarioGuardado } from '../services/authService'

const WHATSAPP_URL = 'https://wa.me/5491100000000'

export function InicioPage() {
    const usuario = obtenerUsuarioGuardado()
    const esPaciente = usuario?.rol === 'PACIENTE'
    const puedePedirTurno =
        usuario?.rol === 'PACIENTE' || usuario?.rol === 'ADMIN'

    return (
        <main className="inicio">
            <section className="inicio-hero" aria-label="Bienvenida">
                <div className="inicio-hero-overlay" />
                <div className="inicio-hero-contenido">
                    <p className="eyebrow">GESTIÓN DE TURNOS</p>
                    <h1 className="inicio-hero-titulo">
                        Bienvenidos al
                        <br />
                        Consultorio
                    </h1>
                    <p className="inicio-hero-texto">
                        Gestioná tus turnos, agendas y estudios en un solo
                        lugar, con una atención simple y organizada.
                    </p>
                    <p className="inicio-hero-bienvenida">
                        Bienvenido/a{usuario ? `, ${usuario.email}` : ''}.
                    </p>
                    {usuario && (
                        <p className="inicio-hero-rol">Rol: {usuario.rol}</p>
                    )}
                    <div className="inicio-hero-acciones">
                        {puedePedirTurno && (
                            <Link to="/turnos/nuevo" className="btn-cream">
                                <span aria-hidden="true">→</span>
                                <span>Solicitá tu turno</span>
                            </Link>
                        )}
                        <Link to="/agendas" className="inicio-link-secundario">
                            Ver agendas
                        </Link>
                    </div>
                </div>
            </section>

            <section className="inicio-servicios" aria-label="Accesos rápidos">
                <div className="inicio-servicios-inner">
                    <span className="eyebrow">NUESTROS SERVICIOS</span>
                    <h2 className="section-title">
                        Cuidá tu salud con
                        <br />
                        <em>atención profesional</em>
                    </h2>
                    <p className="section-lead">
                        Accedé rápidamente a las secciones principales del
                        sistema para consultar información y gestionar tu
                        atención.
                    </p>

                    <div className="inicio-accesos">
                        <Link to="/turnos" className="inicio-acceso">
                            <h3>Turnos</h3>
                            <p>Consultá y gestioná tus turnos.</p>
                        </Link>
                        <Link to="/agendas" className="inicio-acceso">
                            <h3>Agendas</h3>
                            <p>Revisá la disponibilidad por profesional.</p>
                        </Link>
                        <Link to="/profesionales" className="inicio-acceso">
                            <h3>Profesionales</h3>
                            <p>Conocé el equipo profesional.</p>
                        </Link>
                        <Link to="/estudios" className="inicio-acceso">
                            <h3>{esPaciente ? 'Mis Estudios' : 'Estudios'}</h3>
                            <p>Accedé a la información de estudios.</p>
                        </Link>
                    </div>
                </div>
            </section>

            {usuario?.rol === 'ADMIN' && <PanelEstadisticas />}

            <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="whatsapp-fab"
                aria-label="Chatear por WhatsApp"
            >
                <svg
                    viewBox="0 0 32 32"
                    width="28"
                    height="28"
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path d="M16 3C8.82 3 3 8.82 3 16c0 2.29.6 4.54 1.74 6.52L3 29l6.68-1.72A12.93 12.93 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm7.54 18.43c-.32.9-1.86 1.72-2.59 1.83-.66.1-1.5.14-2.43-.15-.56-.18-1.28-.42-2.2-.82-3.87-1.67-6.4-5.56-6.59-5.82-.19-.26-1.57-2.09-1.57-3.99 0-1.9 1-2.83 1.35-3.22.35-.39.77-.49 1.03-.49.26 0 .52.01.75.02.24.01.56-.09.88.67.32.78 1.09 2.67 1.19 2.86.1.19.16.42.03.68-.13.26-.19.42-.39.65-.19.23-.41.51-.58.69-.19.19-.4.4-.17.79.23.39 1.02 1.68 2.19 2.72 1.5 1.34 2.77 1.76 3.16 1.95.39.19.61.16.84-.1.23-.26.97-1.13 1.23-1.52.26-.39.52-.32.87-.19.35.13 2.25 1.06 2.64 1.25.39.19.65.29.74.45.1.16.1.93-.22 1.83z" />
                </svg>
            </a>
        </main>
    )
}
