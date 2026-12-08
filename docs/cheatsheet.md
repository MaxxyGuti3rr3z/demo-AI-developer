# Cheatsheet — Feria Andina

Guía de una página para alguien que se suma al proyecto mañana. Todo lo de acá sale del repo y de `docs/bitacora.md`.

## Los 5 skills que más usamos

| Skill | Para qué | Prompt de ejemplo (resumido) |
|---|---|---|
| **backend** | Implementar o modificar endpoints Express, SQL y reglas de una historia. | «implementar HU1 con SQLite, JWT, bcrypt, middleware de autenticación y de rol, seed y tests» |
| **tech-lead** | Revisar un PR/diseño, desempatar decisiones y verificar que no se salga del brief. | «convertir RF1 a RF5 en historias con 3 criterios testeables y estimación, sin salirse del brief» |
| **qa** | Con la historia terminada: verificar criterios de aceptación, buscar casos borde y escribir tests de integración. | «verificá los criterios de la historia, probá casos borde y escribí tests de integración con Supertest» |
| **devops** | Pipeline, scripts de npm, variables de entorno y README. | «backend Express + TypeScript con GET /health, tests con Vitest y Supertest, workflow de CI y .gitignore» |
| **bitacora** | Registrar cada decisión importante con su veredicto y cómo se verificó. | «registrá en docs/bitacora.md la decisión (fecha, quién, prompt, decisión, por qué, verificación) y la fila en docs/impacto.md» |

## Scripts de npm del backend

Se ejecutan dentro de `backend/`:

- `npm ci` — instala exactamente lo del `package-lock.json`.
- `npm run dev` — servidor en modo watch (`tsx watch src/server.ts`), puerto `3000` por defecto.
- `npm start` — servidor sin watch (`tsx src/server.ts`).
- `npm run seed` — carga los datos de ejemplo (idempotente).
- `npm test` — Vitest + Supertest sobre una base SQLite en memoria.
- `npm run lint` — TypeScript con `tsc --noEmit`.

## Reglas clave del AGENTS.md

- TypeScript sin `any`.
- SQL siempre parametrizado; nunca concatenar strings.
- Sin secretos en el repo: variables de entorno y `.env.example`.
- Cada cooperativa ve y modifica solo lo suyo; lo ajeno responde 404.
- Cada regla de negocio lleva test, incluidos los casos borde.
- Nunca desactivar un test para poner el pipeline en verde.
- No agregar funcionalidades fuera del brief (RF1–RF5).
- Usable en celular.
- Una historia por rama: `feature/<issue>-<nombre>`; commits con Conventional Commits.
- `docs/openapi.yaml` es el contrato: si cambia un endpoint, se actualiza ahí.
- Códigos: 400 datos inválidos, 401 sin login, 403 rol incorrecto, 404 no existe o es ajeno, 409 stock insuficiente.
- Cada decisión importante con IA se registra en `docs/bitacora.md`.

## Errores típicos de la IA en este proyecto

- **better-sqlite3 no compila en Windows:** el agente eligió una librería con build nativo (node-gyp + Visual Studio) que falló en una máquina limpia. Se migró a `node:sqlite`, incluido en Node.
- **@types/node desalineado:** quedó una versión que no coincidía con la de Node (por ejemplo `^26` con Node 24). Fijar la versión acorde.
- **Contrato sin actualizar:** el código devolvía cosas que `openapi.yaml` no documentaba (400 de `DELETE /productos`, formato `Error` en JSON malformado, endpoints/fechas de HU4 fuera del commit) y una rama desactualizada terminó en conflicto del contrato.
- **Test de concurrencia que no prueba una carrera real:** con `node:sqlite` (síncrono) un `Promise.all` no genera carrera; lo que evita la sobreventa es el `UPDATE` condicional (`stock >= cantidad`) dentro de la transacción.
- **Subagentes que consumen la cuota:** el modelo gratuito se quedó sin cuota a mitad de tarea y hubo que cambiar de modelo.

## Cuándo no conviene usar la IA

- **Tareas muy simples y acotadas:** el costo de dirigir y revisar puede no compensar el ahorro (la bitácora de HU3 lo anota: «capaz que no sería tan conveniente… en sí fue algo simple»).
- **Con un modelo gratuito de cuota limitada:** se puede cortar a mitad de tarea (pasó en el backend mínimo / HU1) y te deja el trabajo incompleto.
- **Cuando no puede validar tu entorno real** (compilación nativa en Windows, permisos de herramientas): elegí dependencias sin build nativo y verificá vos mismo.
- **Para definir alcance o criterios de negocio:** en HU1–HU5 la IA propuso criterios incompletos (catálogo del comprador, fecha y hora, definición de venta, casos borde) que hubo que ajustar; conviene que decidas vos y la IA ejecute.
