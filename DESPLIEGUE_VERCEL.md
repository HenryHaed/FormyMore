# Despliegue de FormyMore en Vercel

Guía paso a paso para publicar el proyecto. FormyMore no es una sola app monolítica: cada pieza se sube al servicio que corresponde a su tecnología.

---

## Mapa de tecnologías → dónde se despliega

| Pieza del proyecto | Tecnología | Dónde se sube / crea | URL para empezar |
|--------------------|------------|----------------------|------------------|
| Código fuente | Git | **GitHub** (repo remoto) | [https://github.com/new](https://github.com/new) |
| Frontend | Vue 3 + Vite + Vue Router + Tailwind | **Vercel** (proyecto 1, carpeta `frontend`) | [https://vercel.com/new](https://vercel.com/new) |
| Backend API | Express + TypeScript + TypeORM | **Vercel** (proyecto 2, carpeta `backend`) | [https://vercel.com/new](https://vercel.com/new) |
| Base de datos | PostgreSQL | **Neon** (Postgres en la nube) | [https://console.neon.tech](https://console.neon.tech) |
| Archivos (fotos cifradas, video acuario) | Vercel Blob | **Vercel → Storage → Blob** (en el proyecto del backend) | Dashboard del proyecto backend → pestaña **Storage** |
| Correo (códigos de contraseña) | Nodemailer + Gmail SMTP | Variables de entorno en el backend (no es un deploy aparte) | [Contraseñas de aplicaciones de Google](https://myaccount.google.com/apppasswords) |
| Películas (Televisor) | TMDB API | Variable `TMDB_API_KEY` en el backend | [https://www.themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) |

```
GitHub (FormyMore)
        │
        ├─► Vercel — Frontend (root: frontend)
        │         Vue 3 + Vite
        │         VITE_API_URL → URL del backend
        │
        └─► Vercel — Backend  (root: backend)
                  Express + TypeORM
                       │
                       ├─► Neon PostgreSQL   (DATABASE_URL)
                       └─► Vercel Blob       (STORAGE_DRIVER=vercel-blob)
```

Necesitas **dos proyectos en Vercel** (mismo repo, distinta Root Directory), más Neon y Blob.

---

## 0. Requisitos previos

- Cuenta en [GitHub](https://github.com)
- Cuenta en [Vercel](https://vercel.com/signup) (puedes entrar con GitHub)
- Cuenta en [Neon](https://neon.tech)
- El código de FormyMore listo en tu máquina (`frontend/` y `backend/`)
- Node en Vercel: `engines.node` = `26.x` en `backend/package.json` y `frontend/package.json` (Vercel ya no acepta `20.x`)

---

## 1. Subir el código a GitHub

1. Entra a [https://github.com/new](https://github.com/new).
2. Crea un repositorio (ej. `FormyMore`). No marques “Add README” si ya tienes uno local.
3. En tu PC, desde la raíz del proyecto:

```bash
cd e:/FormyMore
git remote add origin https://github.com/TU_USUARIO/FormyMore.git
git add .
git commit -m "Preparar FormyMore para despliegue"
git push -u origin main
```

(Ajusta la rama si usas `master` u otra.)

**No subas** `backend/.env` ni `frontend/.env` (deben estar en `.gitignore`). Los secretos van en el panel de Vercel.

---

## 2. Base de datos PostgreSQL en Neon

FormyMore usa **PostgreSQL + TypeORM**. En producción no uses Postgres de tu PC: usa Neon.

1. Entra a [https://console.neon.tech](https://console.neon.tech) e inicia sesión.
2. **New Project** → nombre (ej. `formymore`) → región cercana → Create.
3. En el dashboard del proyecto, abre **Connection details** / **Connection string**.
4. Copia la URL tipo:

```text
postgresql://usuario:password@ep-xxxxx.region.aws.neon.tech/neondb?sslmode=require
```

Esa será `DATABASE_URL` del backend.

5. No hace falta crear tablas a mano: con `DB_SYNC=true` en el **primer** arranque del backend, TypeORM crea el esquema. Después cambia a `DB_SYNC=false`.

---

## 3. Backend en Vercel (Express + TypeORM)

El backend vive en la carpeta `backend/` (Express, TypeScript, entrada serverless en `api/index.ts`).

### 3.1 Crear el proyecto

1. Entra a [https://vercel.com/new](https://vercel.com/new).
2. **Import** el repositorio `FormyMore` de GitHub (autoriza Vercel si te lo pide).
3. Configura:

| Campo | Valor |
|-------|--------|
| **Project Name** | `formymore-api` (o el que quieras) |
| **Root Directory** | `backend` → botón **Edit** → elige `backend` |
| **Framework Preset** | Other |
| **Build Command** | déjalo vacío o `npm run build` |
| **Output Directory** | vacío (no aplica; se usa `api/`) |
| **Install Command** | `npm install` |

4. **Aún no hagas Deploy** si puedes editar env vars antes; si ya desplegó, ve a Settings → Environment Variables y Redeploy.

### 3.2 Vercel Blob (almacenamiento de archivos)

En local los archivos van a disco (`STORAGE_DRIVER=local`). En Vercel el disco **no persiste**: hay que usar Blob.

1. En el dashboard del proyecto **backend** en Vercel: [https://vercel.com/dashboard](https://vercel.com/dashboard) → tu proyecto `formymore-api`.
2. Pestaña **Storage** → **Create** / **Connect Store** → **Blob**.
3. Acceso: **Public** (el video del acuario se sirve por URL; las fotos van cifradas antes de guardarse).
4. Conéctalo al proyecto en Production (y Preview si quieres).
5. Vercel inyecta `BLOB_READ_WRITE_TOKEN`. Confirma que exista en **Settings → Environment Variables**.

Comportamiento del acuario: cada subida **sobrescribe** el mismo pathname (`acuario/acuario.mp4`) para no acumular videos y ahorrar espacio.

### 3.3 Variables de entorno del backend

Plantilla lista para importar: **`backend/.env.vercel.example`**.

1. Copia ese archivo, rellena Neon (`DATABASE_URL`), secretos, Blob, SMTP, etc.
2. En Vercel → Environment Variables → **Import .env** (o pega el contenido).
3. No importes el `.env` local de desarrollo tal cual (usa Postgres de PC y `STORAGE_DRIVER=local`).

Tabla de referencia (Environment: Production):

| Variable | Qué poner | Dónde se obtiene |
|----------|-----------|------------------|
| `DATABASE_URL` | Connection string de Neon | Neon → Connection string |
| `DB_SSL` | `true` | — |
| `DB_SYNC` | `true` solo el primer deploy; luego `false` | — |
| `NODE_ENV` | `production` | — |
| `AUTH_SECRET` | Cadena larga aleatoria | Genera una tuya (ej. password manager) |
| `CORS_ORIGIN` | URL del frontend (paso 4); provisionalmente `*` | Tras desplegar el frontend |
| `PUBLIC_API_URL` | URL de este backend (tras el primer deploy) | Vercel → Domains del proyecto API |
| `STORAGE_DRIVER` | `vercel-blob` | — |
| `BLOB_READ_WRITE_TOKEN` | Token del store | Suele crearse al conectar Blob |
| `TMDB_API_KEY` | API Key v3 | [TMDB API settings](https://www.themoviedb.org/settings/api) |
| `FILE_ENCRYPTION_KEY` | 64 caracteres hex | `openssl rand -hex 32` en tu PC |
| `SMTP_HOST` | `smtp.gmail.com` | — |
| `SMTP_PORT` | `587` | — |
| `SMTP_USER` | Tu Gmail de envío | — |
| `SMTP_PASS` | Contraseña de aplicación | [Google App Passwords](https://myaccount.google.com/apppasswords) |
| `SMTP_FROM` | `FormyMore <tu_gmail@gmail.com>` | — |
| `ANDREA_EMAIL` | Correo real de Andrea | — |
| `HENRY_EMAIL` | Correo real de Henry | — |

### 3.4 Desplegar y anotar la URL

1. **Deployments** → **Redeploy** (o el botón Deploy del import).
2. Cuando termine, abre el deployment → copia la URL, ej.:

```text
https://formymore-api.vercel.app
```

3. Pon esa URL en `PUBLIC_API_URL` y vuelve a redeploy si la añadiste después.
4. Prueba: `https://formymore-api.vercel.app/api/health` debe responder JSON con `"status":"ok"`.

---

## 4. Frontend en Vercel (Vue 3 + Vite)

El frontend está en `frontend/` (Vue 3, Vite, Vue Router, Tailwind).

### 4.1 Crear el segundo proyecto

1. Otra vez [https://vercel.com/new](https://vercel.com/new).
2. Importa el **mismo** repo `FormyMore`.
3. Configura:

| Campo | Valor |
|-------|--------|
| **Project Name** | `formymore` (o similar) |
| **Root Directory** | `frontend` |
| **Framework Preset** | Vite (lo suele detectar solo) |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |

### 4.2 Variable de entorno del frontend

**Settings → Environment Variables**:

| Variable | Valor |
|----------|--------|
| `VITE_API_URL` | `https://formymore-api.vercel.app` (la URL del backend, **sin** barra final) |

Importante: `VITE_*` se incrusta en el build. Si cambias la URL del API, hay que **Redeploy** el frontend.

### 4.3 Desplegar

1. Deploy.
2. Copia la URL del frontend, ej.:

```text
https://formymore.vercel.app
```

3. Abre esa URL en el navegador: debe verse la landing.

---

## 5. Cruzar CORS (obligatorio)

El navegador bloquea llamadas del frontend al backend si el origen no está permitido.

1. Proyecto **backend** en Vercel → **Settings → Environment Variables**.
2. Edita `CORS_ORIGIN` = `https://formymore.vercel.app` (la URL real del frontend; sin barra final).
3. **Redeploy** el backend.

Si tienes dominio custom en ambos, usa esas URLs HTTPS.

---

## 6. Comprobar que todo funciona

1. Frontend: login con `Andrea` / `Henry` (contraseñas de seed, salvo que las hayas cambiado).
2. `https://TU-API.vercel.app/api/health` → ok.
3. Ajustes → subir video del acuario (en producción usa Blob y reemplaza el anterior).
4. Televisor → buscar película (requiere `TMDB_API_KEY`).
5. Recuperar / cambiar contraseña → correo SMTP.

---

## 7. Despliegue con CLI (opcional)

Instala la CLI: [https://vercel.com/docs/cli](https://vercel.com/docs/cli)

```bash
npm i -g vercel
```

**Frontend:**

```bash
cd e:/FormyMore/frontend
vercel
# Enlace al proyecto; Root = frontend
vercel --prod
```

**Backend:**

```bash
cd e:/FormyMore/backend
vercel
# Root = backend; pega/confirma env vars en el dashboard
vercel --prod
```

Las variables sensibles conviene definirlas en el dashboard web, no en la terminal.

---

## 8. Actualizar después de cambios

1. `git push` a GitHub.
2. Si el proyecto tiene **Deploy Hooks** / integración Git activa, Vercel redeploya solo.
3. Si cambiaste solo env vars: **Redeploy** sin build cache si hace falta (frontend: obligatorio si cambió `VITE_API_URL`).

---

## 9. Problemas frecuentes

| Problema | Qué revisar |
|----------|-------------|
| Frontend carga pero login falla / CORS | `CORS_ORIGIN` = URL exacta del frontend; redeploy backend |
| Frontend llama a `localhost` | `VITE_API_URL` mal o no redeployaste tras cambiarla |
| `/api/health` 500 / DB | `DATABASE_URL`, `DB_SSL=true`, Neon activo |
| Fotos o acuario no guardan | `STORAGE_DRIVER=vercel-blob` + `BLOB_READ_WRITE_TOKEN` + store Public conectado |
| TMDB 502 / vacío | `TMDB_API_KEY` (API Key v3, no el read token) |
| Correo no llega | SMTP Gmail con **contraseña de aplicación**, 2FA activo |
| Tablas vacías | Primer deploy con `DB_SYNC=true`, luego `false` |

---

## 10. Checklist final

- [ ] Repo en GitHub  
- [ ] Neon con `DATABASE_URL`  
- [ ] Vercel proyecto backend (`Root Directory: backend`)  
- [ ] Blob Public conectado al backend  
- [ ] Variables del backend configuradas  
- [ ] `/api/health` responde ok  
- [ ] Vercel proyecto frontend (`Root Directory: frontend`)  
- [ ] `VITE_API_URL` apunta al backend  
- [ ] `CORS_ORIGIN` apunta al frontend  
- [ ] Login y una función (cartas / televisor / acuario) probados en producción  
