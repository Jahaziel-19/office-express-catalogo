# Office Express

Catálogo digital administrable para un centro de copiado y papelería.

El sistema se compone de dos áreas:

- **Panel administrativo:** gestión de categorías, productos, presentaciones (variantes), imágenes y control de publicación.
- **Catálogo público:** visualización de productos publicados, exploración por categorías, búsqueda y detalle con variantes y precios.

## Stack

| Área | Tecnología |
|---|---|
| Frontend | React + Vite + TypeScript |
| Estilos | Tailwind CSS (tokens de diseño) |
| Backend | Django + Django REST Framework |
| Base de datos | PostgreSQL 17 (local) |
| Autenticación | Usuario de Django + Token de DRF |

## Estructura

```text
catalogo/
├─ backend/              # Django + DRF (config, accounts, catalog)
│  ├─ config/            # settings, urls, vistas base (health)
│  ├─ accounts/          # login / logout / me (Token de DRF)
│  └─ catalog/           # categorías, productos, variantes + seed_demo
├─ frontend/             # React + Vite + TypeScript
│  └─ src/               # components, layouts, pages, services, context
└─ docker-compose.yml    # PostgreSQL alternativo (opcional)
```

## Requisitos

- Python 3.13+
- Node.js 20+
- PostgreSQL 17 en ejecución local (puerto `5432`)

## Puesta en marcha

### 1. Base de datos

Con el rol `postgres`, crea el usuario y la base de datos del proyecto:

```sql
CREATE ROLE office_express WITH LOGIN PASSWORD '<contraseña-segura>' CREATEDB;
CREATE DATABASE office_express OWNER office_express;
```

La configuración se lee de `backend/.env` (copia `backend/.env.example` y ajusta los valores). Define una `DJANGO_SECRET_KEY` y una `DB_PASSWORD` seguras que coincidan con el rol y la base de datos anteriores; por defecto apunta a `localhost:5432`.

### 2. Backend

```bash
cd backend
.venv\Scripts\activate            # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo        # datos de demostración (opcional)
python manage.py runserver        # http://localhost:8000
```

### 3. Frontend

```bash
cd frontend
npm install
copy .env.example .env            # ajusta VITE_API_URL si es necesario
npm run dev                       # http://localhost:5173
```

## Acceso de demostración

El comando `seed_demo` crea un usuario administrador de demostración, pero **sin contraseña por defecto en el código**: defínela en el entorno antes de ejecutarlo (el correo puede ajustarse con `SEED_ADMIN_EMAIL`):

```powershell
$env:SEED_ADMIN_PASSWORD = "<contraseña-segura>"
python manage.py seed_demo
```

## API

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login/` | Inicia sesión y devuelve el token |
| POST | `/api/auth/logout/` | Invalida el token |
| GET | `/api/auth/me/` | Usuario autenticado |
| GET/POST | `/api/categories/` | Lista / crea categorías |
| GET/PATCH | `/api/categories/{id}/` | Detalle / edición de categoría |
| GET/POST | `/api/products/` | Lista / crea productos |
| GET/PATCH | `/api/products/{id}/` | Detalle / edición de producto |
| GET/POST | `/api/products/{id}/variants/` | Lista / crea presentaciones |
| GET/PATCH | `/api/variants/{id}/` | Detalle / edición de presentación |
| GET | `/api/public/categories/` | Categorías activas |
| GET | `/api/public/products/` | Productos visibles (filtros `search`, `category`) |
| GET | `/api/public/products/{id}/` | Detalle con variantes activas |
| GET | `/api/health/` | Estado del servicio y la base de datos |

Los endpoints de administración requieren la cabecera `Authorization: Token <token>`.

## Pruebas

```bash
cd backend
python manage.py test
```

Cubren las reglas de negocio (visibilidad pública, categoría inactiva, publicación con variantes) y la autenticación por correo.
