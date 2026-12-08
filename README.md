# Feria Andina

Feria Andina es un MVP de pedidos y stock para cooperativas artesanales, con la cooperativa de ejemplo «Manos de la Quebrada».  
Tiene dos roles (cooperativa y comprador): la cooperativa gestiona su catálogo y el comprador arma pedidos sin superar el stock disponible.

## Qué incluye el MVP (RF1 a RF5)

- **RF1 — Login con roles:** dos roles (`cooperativa` y `comprador`) con login simple (JWT).
- **RF2 — ABM de productos con stock:** crear, editar, listar y eliminar productos con su stock.
- **RF3 — Pedido del comprador:** el comprador arma y confirma un pedido; no se puede pedir más que el stock (409).
- **RF4 — Estado del pedido:** la cooperativa avanza `recibido → preparado → entregado`.
- **RF5 — Panel de ventas:** ventas por producto y por mes.

Fuera del MVP: pagos en línea, envíos con seguimiento, notificaciones y app nativa.

## Requisitos

- **Node.js 22.13 o superior.** El backend usa el módulo `node:sqlite`, incluido en Node.
- **npm.**
- Los comandos de ejemplo están pensados para **Windows con PowerShell**.

## Instalación y arranque del backend

Todo se ejecuta dentro de la carpeta `backend/`.

1. Entrá a la carpeta del backend:
   ```powershell
   cd backend
   ```

2. Instalá las dependencias exactas del lockfile:
   ```powershell
   npm ci
   ```

3. Copiá el archivo de ejemplo de variables de entorno:
   ```powershell
   Copy-Item .env.example .env
   ```

4. Abrí `backend/.env` y completá `JWT_SECRET` con un valor propio (no lo subas al repositorio):
   ```
   JWT_SECRET=un-valor-largo-y-secreto
   ```

   El servidor reconoce además estas variables opcionales (con sus valores por defecto en el código):
   - `PORT` → puerto HTTP (por defecto `3000`).
   - `DATABASE_PATH` → archivo SQLite (por defecto `data.sqlite`, ignorado por git).

5. Cargá los datos de ejemplo (cooperativa, usuarios y productos). Es idempotente:
   ```powershell
   npm run seed
   ```

6. Arrancá el servidor en modo desarrollo:
   ```powershell
   npm run dev
   ```

   El servidor queda escuchando en `http://localhost:3000` (o el `PORT` configurado). Podés comprobar que está vivo con:
   ```powershell
   Invoke-RestMethod -Uri http://localhost:3000/health
   ```

## Instalación y arranque del frontend

Con el backend corriendo en `http://localhost:3000`:

1. Entrá a la carpeta del frontend:
   ```powershell
   cd frontend
   ```

2. Instalá las dependencias exactas del lockfile:
   ```powershell
   npm ci
   ```

3. Arrancá Vite:
   ```powershell
   npm run dev
   ```

Vite queda en `http://localhost:5173` y hace proxy de `/api` hacia `http://localhost:3000` quitando el prefijo `/api` (ver `vite.config.ts`). No hace falta CORS ni tocar el backend.

Pantallas:

- Login: ingreso con los roles `cooperativa` y `comprador` (`/auth/login`).
- Cooperativa: productos con alta y edición (nombre, precio y stock); pedidos con cambio de estado (`recibido → preparado → entregado`); panel de ventas por producto y por mes.
- Comprador: elige una cooperativa y ve su catálogo, con los productos agotados bloqueados y el control de cantidad limitado al stock; arma y confirma un pedido (con mensaje claro ante el 409 de stock insuficiente) y consulta «Mis pedidos» con estado y total.

Tests y lint del frontend (desde `frontend/`):

```powershell
npm test
npm run lint
```

## Usuarios de ejemplo (solo demo)

El `seed` crea estos usuarios:

| Rol | Usuario | Contraseña |
|---|---|---|
| cooperativa | `cooperativa` | `cooperativa123` |
| comprador | `comprador` | `comprador123` |

> Son **datos de demostración** generados por el seed. No los uses en un entorno real.

## Tests y lint

Desde `backend/`:

```powershell
npm test
npm run lint
```

- `npm test` corre Vitest + Supertest sobre una base SQLite en memoria.
- `npm run lint` corre TypeScript con `tsc --noEmit`.

El CI de GitHub Actions (`.github/workflows/ci.yml`) corre en cada pull request y en cada push a `main` con dos jobs sobre Node 24 y caché de npm: `verify` trabaja en `backend/` y ejecuta `npm ci`, `npm run lint` y `npm test`; `frontend` trabaja en `frontend/` y ejecuta `npm ci`, `npm run lint`, `npm test` y `npm run build`.

## Endpoints (resumen)

El contrato completo está en [docs/openapi.yaml](docs/openapi.yaml).

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/auth/login` | público | Inicia sesión y devuelve `token` y `rol`. |
| GET | `/productos` | cooperativa | Lista los productos de la cooperativa autenticada. |
| POST | `/productos` | cooperativa | Crea un producto. |
| PUT | `/productos/{id}` | cooperativa | Edita un producto propio. |
| DELETE | `/productos/{id}` | cooperativa | Elimina un producto propio (409 si tiene pedidos asociados). |
| GET | `/cooperativas` | comprador | Lista las cooperativas disponibles. |
| GET | `/cooperativas/{cooperativaId}/productos` | comprador | Catálogo de una cooperativa. |
| GET | `/pedidos` | cooperativa y comprador | Pedidos según el rol (filtro opcional `?estado=`). |
| POST | `/pedidos` | comprador | Crea un pedido y controla el stock. |
| PATCH | `/pedidos/{id}/estado` | cooperativa | Cambia el estado del pedido. |
| GET | `/ventas` | cooperativa | Panel de ventas por producto y por mes. |
| GET | `/health` | público | Estado del servicio (no figura en el contrato). |

## Recorrido completo (PowerShell)

Requisitos: el servidor corriendo (`npm run dev`) y el `seed` ya ejecutado. En otra ventana de PowerShell:

```powershell
# 1) Login como cooperativa
$loginCoop = Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/login `
  -ContentType 'application/json' `
  -Body (@{ usuario = 'cooperativa'; password = 'cooperativa123' } | ConvertTo-Json)
$tokenCoop = $loginCoop.token

# 2) Crear un producto
$producto = Invoke-RestMethod -Method Post -Uri http://localhost:3000/productos `
  -Headers @{ Authorization = "Bearer $tokenCoop" } `
  -ContentType 'application/json' `
  -Body (@{ nombre = 'Mate de prueba'; precio = 1500; stock = 5 } | ConvertTo-Json)

# 3) Login como comprador
$loginComprador = Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/login `
  -ContentType 'application/json' `
  -Body (@{ usuario = 'comprador'; password = 'comprador123' } | ConvertTo-Json)
$tokenComprador = $loginComprador.token

# 4) Crear un pedido con 2 unidades del producto
$pedido = Invoke-RestMethod -Method Post -Uri http://localhost:3000/pedidos `
  -Headers @{ Authorization = "Bearer $tokenComprador" } `
  -ContentType 'application/json' `
  -Body (@{ cooperativaId = $producto.cooperativaId; items = @(@{ productoId = $producto.id; cantidad = 2 }) } | ConvertTo-Json -Depth 5)

# 5) La cooperativa cambia el estado del pedido
$pedidoActualizado = Invoke-RestMethod -Method Patch -Uri "http://localhost:3000/pedidos/$($pedido.id)/estado" `
  -Headers @{ Authorization = "Bearer $tokenCoop" } `
  -ContentType 'application/json' `
  -Body (@{ estado = 'preparado' } | ConvertTo-Json)

# 6) La cooperativa consulta el panel de ventas
$ventas = Invoke-RestMethod -Method Get -Uri http://localhost:3000/ventas `
  -Headers @{ Authorization = "Bearer $tokenCoop" }
```

## Estructura de carpetas

```
.
├─ backend/               # API Node + Express + TypeScript
│  ├─ src/                # rutas, auth, productos, pedidos, ventas, db y seed
│  ├─ .env.example        # variables de entorno de ejemplo
│  ├─ package.json
│  └─ package-lock.json
├─ docs/                  # documentación y contrato
├─ frontend/              # SPA React + TypeScript + Redux Toolkit (Vite)
├─ .github/workflows/     # CI (lint + tests)
├─ .agents/               # skills de los roles del equipo
├─ AGENTS.md              # contexto y reglas del proyecto
└─ README.md
```

Documentación útil:

- Plan de historias: [docs/plan.md](docs/plan.md)
- Bitácora de decisiones: [docs/bitacora.md](docs/bitacora.md)
- Impacto del uso de IA: [docs/impacto.md](docs/impacto.md)
- Hoja de atajos: [docs/cheatsheet.md](docs/cheatsheet.md)

## Próximos pasos

- Nombre de producto único por cooperativa.
- Mostrar el nombre del producto en los ítems de pedido (el contrato no lo incluye).
- Pagos en línea.
- Envíos con seguimiento.
- Notificaciones.
- App nativa.
- Guardar el precio en centavos enteros (hoy se almacena como `REAL`; conviene evitar decimales flotantes para dinero).
- Documentar la respuesta **500** (error interno) en `docs/openapi.yaml`: el código ya la devuelve, pero el contrato no la describe.
