# TF Integrador - Frontend

Frontend de una aplicación web para la gestión de una clínica: usuarios, pacientes, profesionales, estudios, autorizaciones, agendas, espacios, turnos, tarifas y pagos. Cuenta con autenticación, registro y recuperación de contraseña, y rutas protegidas según el rol del usuario (`ADMIN`, `PROFESIONAL` o `PACIENTE`).

## Integrantes

- Foricher Castellón, Juan
- Franco, Adrian Emmanuel
- Ramirez Labadie, Ignacio
- Stallone, Ramiro

## Tecnologías

- React 19
- TypeScript
- Vite
- React Router
- Axios
- Vitest y Testing Library
- ESLint y Prettier
- Husky

## Cómo clonar

```bash
git clone https://github.com/ramirostall/TF-Integrador-Frontend.git
cd TF-Integrador-Frontend
```

## Cómo instalar

Requiere Node.js y npm instalados. Para instalar las dependencias exactas registradas en `package-lock.json`:

```bash
npm ci
```

## Cómo correrlo en local

1. Crear el archivo `.env` en la raíz del proyecto a partir de `.env.example`, con la URL del backend local:

    ```bash
    VITE_API_URL=http://localhost:3000/api
    ```

    Si ya existe un `.env` con otra URL (por ejemplo, un backend desplegado), reemplazar el valor de `VITE_API_URL` para apuntar al backend local.

2. Iniciar el servidor de desarrollo con el backend corriendo en `http://localhost:3000/api`:

    ```bash
    npm run dev
    ```

3. Abrir la URL que muestra Vite en la terminal (por defecto, `http://localhost:5173`).

## Estado del proyecto

Este es un proyecto en desarrollo: algunas funcionalidades pueden estar incompletas o sufrir cambios.
