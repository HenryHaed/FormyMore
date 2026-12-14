# FormyMore

App web con lienzo interactivo, drag-and-drop de objetos y dinámicas de pareja.

## Estructura del proyecto

```
FormyMore/
├── backend/          # Node.js + Express + TypeORM + PostgreSQL
│   ├── .env          # Credenciales (no subir a git)
│   ├── .env.example  # Plantilla de variables
│   └── src/
│       ├── entities/ # Modelos TypeORM (19 tablas)
│       ├── data-source.ts
│       └── index.ts
├── frontend/         # Vue 3 + Vite + TypeScript + Tailwind
│   ├── .env
│   └── src/views/    # Landing, Login y secciones protegidas
└── sqlesquema.md     # Diseño de base de datos (referencia)
```

---

## Requisitos previos

Instala lo siguiente antes de empezar:

| Software | Versión recomendada | Para qué |
|----------|---------------------|----------|
| [Node.js](https://nodejs.org/) | 20 LTS o superior | Backend y frontend |
| [PostgreSQL](https://www.postgresql.org/download/) | 14+ | Base de datos |
| [pgAdmin 4](https://www.pgadmin.org/) | Última | Administrar PostgreSQL (GUI) |
| Git (opcional) | — | Control de versiones |

En Windows, el instalador de PostgreSQL suele incluir pgAdmin.

Comprueba Node en una terminal:

```bash
node -v
npm -v
```

---

## 1. Crear la base de datos en pgAdmin

Si **ya tienes** la base `FormyMore`, salta al paso 2.

### 1.1 Abrir pgAdmin y conectar al servidor

1. Abre **pgAdmin 4**.
2. En el panel izquierdo: **Servers** → tu servidor (ej. `PostgreSQL 16`).
3. Introduce la contraseña del usuario `postgres` si te la pide.

### 1.2 Crear la base de datos

1. Clic derecho en **Databases** → **Create** → **Database…**
2. Completa:
   - **Database**: `FormyMore` (respetar mayúsculas/minúsculas)
   - **Owner**: `postgres` (o tu usuario)
3. Pestaña **Definition** (opcional): Encoding `UTF8`.
4. Pulsa **Save**.

Deberías ver `FormyMore` en la lista de Databases.

### 1.3 (Opcional) Verificar con Query Tool

1. Clic derecho en `FormyMore` → **Query Tool**.
2. Ejecuta:

```sql
SELECT current_database();
```

Debe devolver `FormyMore`.

> Las **tablas** no hace falta crearlas a mano. TypeORM las genera al arrancar el backend (`DB_SYNC=true`).

---

## 2. Configurar el backend

### 2.1 Abrir Terminal 1 (backend)

En Cursor/VS Code: **Terminal → New Terminal**, o abre Git Bash / PowerShell / CMD.

```bash
cd e:/FormyMore/backend
```

(Ajusta la ruta si tu carpeta está en otro sitio.)

### 2.2 Variables de entorno

Copia la plantilla y edita con tus datos reales de PostgreSQL:

```bash
cp .env.example .env
```

En Windows (PowerShell), si `cp` no existe:

```powershell
Copy-Item .env.example .env
```

Edita `backend/.env`:

```env
PORT=3005

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=tu_password_de_postgres
DB_DATABASE=FormyMore

DB_SYNC=true
DB_LOGGING=true

NODE_ENV=development

AUTH_SECRET=cambia-este-secreto-local
CORS_ORIGIN=http://localhost:5175

TMDB_API_KEY=pega_aqui_tu_key_de_tmdb
FILE_ENCRYPTION_KEY=genera_con_openssl_rand_hex_32
STORAGE_DRIVER=local
```

| Variable | Descripción |
|----------|-------------|
| `DB_PASSWORD` | La misma que usas al entrar a pgAdmin / PostgreSQL |
| `DB_DATABASE` | Debe ser exactamente `FormyMore` |
| `DB_SYNC` | `true` en desarrollo: crea/actualiza tablas al iniciar |
| `TMDB_API_KEY` | API key de The Movie Database (Televisor) |
| `FILE_ENCRYPTION_KEY` | 64 hex chars para cifrar fotos (`openssl rand -hex 32`) |
| `STORAGE_DRIVER` | `local` en desarrollo; `vercel-blob` en Vercel más adelante |

### Cómo obtener las API keys

**TMDB (obligatoria para buscar películas)**

1. Crea cuenta en [https://www.themoviedb.org/signup](https://www.themoviedb.org/signup)
2. Confirma el email.
3. Entra a [https://www.themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)
4. Solicita una **API Key** (tipo Developer / v3 auth).
5. Copia la **API Key (v3 auth)** y pégala en `TMDB_API_KEY` del `.env`.
6. Reinicia el backend.

**YouTube Music**

No hace falta API key: se pegan enlaces de playlists (`music.youtube.com` o playlist de YouTube).

**Cifrado de fotos (local)**

```bash
openssl rand -hex 32
```

Pega el resultado en `FILE_ENCRYPTION_KEY`.

**Vercel Blob (producción)**

1. En el proyecto del **backend** en Vercel → Storage → Blob → Create (**Public**).
2. Copia el token `BLOB_READ_WRITE_TOKEN`.
3. Variables: `STORAGE_DRIVER=vercel-blob` y `BLOB_READ_WRITE_TOKEN=...`.
4. El video del acuario se sube desde el navegador a Blob y **sobrescribe** el mismo archivo (`acuario/acuario.mp4`) para no acumular espacio.

**SMTP / Gmail (cambiar contraseña con código)**

1. En Google: cuenta → Seguridad → [Contraseñas de aplicaciones](https://myaccount.google.com/apppasswords) (activa 2FA antes).
2. Crea una contraseña de app para “Correo”.
3. En `backend/.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu_gmail@gmail.com
SMTP_PASS=xxxx xxxx xxxx xxxx
SMTP_FROM=FormyMore <tu_gmail@gmail.com>
ANDREA_EMAIL=camythor2025@gmail.com
HENRY_EMAIL=aguila.adartse5@gmail.com
```

4. Reinicia el backend. Los correos de Andrea/Henry deben ser Gmail reales para recibir el código.
5. También puedes recuperar desde el login: “¿Olvidaste la contraseña?”.

### 2.3 Instalar dependencias e iniciar

```bash
npm install
npm run start:dev
```

Si todo va bien verás algo como:

```
Database connected: FormyMore
Tables synced (19): albumes_fotos, catalogo_objetos, citas_salidas, ...
Server running on http://localhost:3005
```

Prueba en el navegador: [http://localhost:3005/api/health](http://localhost:3005/api/health)

### 2.4 Verificar tablas en pgAdmin

1. En pgAdmin: `FormyMore` → **Schemas** → **public** → **Tables**.
2. Pulsa **Refresh** (F5) si no aparecen.
3. Deberías ver estas 19 tablas:

| Módulo | Tablas |
|--------|--------|
| Usuarios / habitación | `parejas`, `usuarios`, `configuracion_habitacion`, `catalogo_objetos`, `objetos_habitacion` |
| Tokens | `transacciones_tokens`, `peticiones_secretas` |
| Mensajes | `mensajes_chat`, `preguntas` |
| Tareas | `tareas` |
| Multimedia | `solicitudes_multimedia`, `albumes_fotos`, `fotos` |
| Música | `playlists` |
| Juegos | `juegos_dinamicas`, `historial_juegos` |
| Citas | `citas_salidas` |
| Notas | `notas_privadas`, `notas_compartidas` |

### 2.5 Scripts útiles del backend

```bash
npm run start:dev    # Servidor en modo desarrollo (recarga automática)
npm run dev          # Alias de start:dev
npm run build        # Compilar TypeScript → dist/
npm run start        # Ejecutar build de producción
npm run schema:sync  # Forzar sincronización de esquema TypeORM
npm run schema:log   # Ver SQL que aplicaría el sync (sin ejecutar)
```

**Importante:** con `DB_SYNC=true` no uses sync en producción; más adelante se usarán migraciones.

---

## 3. Configurar el frontend

### 3.1 Abrir Terminal 2 (frontend)

**No cierres** la Terminal 1 del backend. Abre otra terminal:

```bash
cd e:/FormyMore/frontend
```

### 3.2 Variables de entorno

```bash
cp .env.example .env
```

Contenido típico de `frontend/.env`:

```env
VITE_API_URL=http://localhost:3005
```

### 3.3 Instalar e iniciar

```bash
npm install
npm run dev
```

Verás algo como:

```
  VITE v6.x  ready in ... ms
  ➜  Local:   http://localhost:5175/
```

Abre: [http://localhost:5175](http://localhost:5175)

### 3.4 Rutas de la app

| URL | Pantalla | Notas |
|-----|----------|--------|
| `/` | Landing | Imagen de fondo `bedroomvin.png`; muestra la cuenta si hay sesión |
| `/login` | Login | Botón **Iniciar Sesión** desde la landing |
| `/inventario` | Inventario | Protegida; disponible tras iniciar sesión |
| `/pareja` | Pareja | Protegida; disponible tras iniciar sesión |
| `/ajustes` | Ajustes | Protegida; disponible tras iniciar sesión |

Usuarios iniciales creados en PostgreSQL al arrancar el backend:

| Usuario | Contraseña |
|---------|------------|
| `Andrea` | `Password123.` |
| `Henry` | `Password123.` |

Las contraseñas se guardan como hash PBKDF2 con salt individual en `usuarios.contrasena_hash`. El frontend inicia sesión contra `POST /api/auth/login` y guarda un token de sesión firmado.

Economía de tokens:

| Acción | Regla |
|--------|-------|
| Asignar token | Desde la moneda pixelada de la landing, el usuario autenticado asigna `1` token al otro usuario |
| Acumular tokens | El receptor suma tokens en `usuarios.saldo_tokens` |
| Convertir SuperToken | El usuario puede canjear `20` tokens propios por `1` SuperToken |
| Auditoría | Cada asignación se registra en `transacciones_tokens` |

---

## 4. Cómo trabajar día a día (resumen de terminales)

Necesitas **2 terminales abiertas a la vez**:

```
┌─────────────────────────────┐  ┌─────────────────────────────┐
│  TERMINAL 1 — Backend       │  │  TERMINAL 2 — Frontend      │
│  cd backend                 │  │  cd frontend                │
│  npm run start:dev          │  │  npm run dev                │
│  → :3005                    │  │  → :5175                    │
└─────────────────────────────┘  └─────────────────────────────┘
                 │                              │
                 └────────── PostgreSQL ────────┘
                      (servicio en marcha)
                      DB: FormyMore
```

### Checklist rápido

1. Servicio **PostgreSQL** en ejecución (Windows: Servicios, o el tray icon de Postgres).
2. Base de datos `FormyMore` creada en pgAdmin.
3. `backend/.env` con password y `DB_DATABASE=FormyMore`.
4. Terminal 1: `cd backend && npm run start:dev`.
5. Terminal 2: `cd frontend && npm run dev`.
6. Navegador: `http://localhost:5175`.

---

## 5. Problemas frecuentes

| Problema | Qué revisar |
|----------|-------------|
| `password authentication failed` | `DB_PASSWORD` en `backend/.env` |
| `database "FormyMore" does not exist` | Créala en pgAdmin con ese nombre exacto |
| `ECONNREFUSED 5432` | PostgreSQL no está corriendo |
| Backend arranca pero no hay tablas | `DB_SYNC=true` y reinicia `npm run start:dev`; Refresh en pgAdmin |
| Frontend no habla con API | Backend en `:3005`; `VITE_API_URL` correcto |
| Puerto 3005 o 5175 ocupado | Cierra el proceso anterior o cambia `PORT` / puerto de Vite |

---

## 6. Despliegue en Vercel

Hace falta **dos proyectos** en Vercel (frontend + backend) más una base Postgres en la nube (Neon recomendado) y un Blob store público.

### 6.1 Base de datos (Neon)

1. Crea cuenta en [https://neon.tech](https://neon.tech) → New Project.
2. Copia el connection string (`DATABASE_URL`, con `sslmode=require`).
3. (Opcional) En el primer arranque del backend con `DB_SYNC=true` se crean las tablas; luego pon `DB_SYNC=false`.

### 6.2 Backend en Vercel

1. Sube el repo a GitHub (si aún no está).
2. En [vercel.com/new](https://vercel.com/new) → Importa el repo.
3. **Root Directory:** `backend`.
4. Framework: Other. Build Command vacío o `npm run build`. Output vacío (usa `api/`).
5. Crea **Storage → Blob** (acceso **Public**) y conéctalo al proyecto.
6. Environment Variables:

| Variable | Valor |
|----------|--------|
| `DATABASE_URL` | URL de Neon |
| `DB_SYNC` | `true` solo el primer deploy; luego `false` |
| `DB_SSL` | `true` |
| `NODE_ENV` | `production` |
| `AUTH_SECRET` | secreto largo aleatorio |
| `CORS_ORIGIN` | `https://TU-FRONTEND.vercel.app` |
| `PUBLIC_API_URL` | `https://TU-BACKEND.vercel.app` |
| `TMDB_API_KEY` | tu key |
| `FILE_ENCRYPTION_KEY` | `openssl rand -hex 32` |
| `STORAGE_DRIVER` | `vercel-blob` |
| `BLOB_READ_WRITE_TOKEN` | (auto si conectaste Blob) |
| `SMTP_*` / `ANDREA_EMAIL` / `HENRY_EMAIL` | igual que en local |

7. Deploy. Anota la URL del backend (ej. `https://formymore-api.vercel.app`).

### 6.3 Frontend en Vercel

1. Otro proyecto en Vercel → mismo repo.
2. **Root Directory:** `frontend`.
3. Framework: Vite (detectado). Build: `npm run build`. Output: `dist`.
4. Variable:

| Variable | Valor |
|----------|--------|
| `VITE_API_URL` | `https://TU-BACKEND.vercel.app` (sin barra final) |

5. Deploy. Anota la URL (ej. `https://formymore.vercel.app`).
6. Vuelve al backend y actualiza `CORS_ORIGIN` con la URL real del frontend → Redeploy.

### 6.4 Resumen rápido

```
GitHub repo FormyMore
        │
        ├─► Vercel proyecto A  (root: frontend)  →  https://….vercel.app
        │         VITE_API_URL ──► backend
        │
        └─► Vercel proyecto B  (root: backend)   →  https://….vercel.app
                  │
                  ├─ Neon Postgres (DATABASE_URL)
                  └─ Vercel Blob   (STORAGE_DRIVER=vercel-blob)
```

CLI opcional:

```bash
npm i -g vercel
cd frontend && vercel          # sigue el asistente; root = frontend
cd ../backend && vercel       # root = backend; pega las env vars
```

---

## 7. Stack técnico

- **Backend:** Express, TypeORM, PostgreSQL (`pg`), TypeScript, Vercel Blob
- **Frontend:** Vue 3, Vue Router, Vite, Tailwind CSS
- **Esquema:** definido en `sqlesquema.md` e implementado en `backend/src/entities/`
