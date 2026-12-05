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

    El login y el registro usan Google reCAPTCHA v2 (casilla "No soy un robot"). Agregar también la clave del sitio:

    ```bash
    VITE_RECAPTCHA_SITE_KEY=<tu-site-key-de-recaptcha-v2>
    ```

    Para obtenerla, entrar a <https://www.google.com/recaptcha/admin/create>, elegir **reCAPTCHA v2 → casilla "No soy un robot"** y registrar `localhost` y el dominio de producción (`trabajo-final-integrador.netlify.app`), sin protocolo ni puerto. Google entrega dos claves: la **clave del sitio** va acá (y en Netlify) y la **clave secreta** va en `RECAPTCHA_SECRET_KEY` del backend. Las dos tienen que ser del mismo par.

    La site key de prueba que publica Google ya no funciona: el widget muestra "la clave del sitio web no es válida". Vite lee el `.env` solo al arrancar, así que después de cambiarlo hay que reiniciar `npm run dev`.

2. Iniciar el servidor de desarrollo con el backend corriendo en `http://localhost:3000/api`:

    ```bash
    npm run dev
    ```

3. Abrir la URL que muestra Vite en la terminal (por defecto, `http://localhost:5173`).

## Estado del proyecto

Este es un proyecto en desarrollo: algunas funcionalidades pueden estar incompletas o sufrir cambios.
