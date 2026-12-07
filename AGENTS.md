# AGENTS.md · Feria Andina

## Proyecto
MVP de pedidos y stock para cooperativas artesanales («Manos de la Quebrada»).
Dos roles: cooperativa y comprador. Solo se construye lo que está en el brief (RF1 a RF5).
Fuera del MVP: pagos en línea, envíos con seguimiento, notificaciones y app nativa.

## Requerimientos
- RF1: dos roles con login simple
- RF2: ABM de productos con stock
- RF3: el comprador arma un pedido y lo confirma; no se puede pedir más que el stock (409)
- RF4: la cooperativa cambia el estado del pedido: recibido → preparado → entregado
- RF5: panel con ventas por producto y por mes

## Stack
- Backend (backend/): Node + Express + TypeScript, SQL con consultas parametrizadas
- Frontend (frontend/): React + TypeScript + Redux Toolkit
- Tests: Vitest, Testing Library, Supertest
- CI: GitHub Actions (lint + tests en cada PR)

## Reglas
- TypeScript sin `any`
- Consultas SQL siempre parametrizadas, nunca concatenar strings
- Sin secretos en el repo: variables de entorno y `.env.example`
- Cada cooperativa ve y modifica solo lo suyo (404 si el recurso es de otra)
- Cada regla de negocio lleva test con casos borde
- Nunca desactivar un test para poner el pipeline en verde
- No agregar funcionalidades que no estén en el brief
- Usable en celular

## Convenciones
- Una historia por rama: feature/<issue>-<nombre>
- Commits con Conventional Commits
- El contrato de la API es docs/openapi.yaml; si un endpoint cambia, se actualiza ahí
- Códigos de error: 400 datos inválidos, 401 sin login, 403 rol incorrecto, 404 no existe o es ajeno, 409 stock insuficiente

## Agentes
Los roles están en .agents/skills/: tech-lead, backend, frontend, qa, devops y bitacora.
Cada decisión importante con IA se registra en docs/bitacora.md.