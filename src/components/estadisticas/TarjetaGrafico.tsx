import { useId, type ReactNode } from 'react'

interface Props {
    titulo: string
    descripcion?: string
    cargando: boolean
    error: string
    vacio: boolean
    // Controles que van al lado del título (por ejemplo el toggle de período).
    acciones?: ReactNode
    // Tabla con los mismos datos del gráfico, para lectores de pantalla.
    tabla: ReactNode
    children: ReactNode
}

export function TarjetaGrafico({
    titulo,
    descripcion,
    cargando,
    error,
    vacio,
    acciones,
    tabla,
    children,
}: Props) {
    const idTitulo = useId()

    function contenido() {
        if (cargando) return <p className="grafico-estado">Cargando...</p>
        if (error) {
            return (
                <p role="alert" className="mensaje-error grafico-estado">
                    {error}
                </p>
            )
        }
        if (vacio) {
            return <p className="grafico-estado">No hay turnos para mostrar.</p>
        }
        return (
            <>
                {children}
                <details className="grafico-tabla">
                    <summary>Ver tabla</summary>
                    {tabla}
                </details>
            </>
        )
    }

    return (
        <section className="tarjeta-grafico" aria-labelledby={idTitulo}>
            <header className="tarjeta-grafico-encabezado">
                <div>
                    <h2 id={idTitulo}>{titulo}</h2>
                    {descripcion && <p>{descripcion}</p>}
                </div>
                {acciones}
            </header>
            {contenido()}
        </section>
    )
}
