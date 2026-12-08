# Plan de historias — Feria Andina (RF1–RF5)

> Alcance: solo lo definido en el brief (RF1–RF5). Fuera del MVP: pagos en línea, envíos con seguimiento, notificaciones y app nativa.
> Roles: cooperativa y comprador.

## HU1 — Login con roles (RF1)

**Como** usuario (cooperativa o comprador), **quiero** iniciar sesión con mi rol, **para** acceder solo a las funciones que me corresponden.

**Criterios de aceptación**
1. Un login con credenciales válidas devuelve una sesión con el rol (`cooperativa` o `comprador`); credenciales inválidas responden 401.
2. Un endpoint protegido sin sesión responde 401, y con el rol incorrecto responde 403.
3. Un login sin usuario o sin contraseña responde 400.

**Estimación:** M

## HU2 — ABM de productos con stock (RF2)

**Como** cooperativa, **quiero** crear, editar, listar y eliminar mis productos con su stock, **para** mantener mi catálogo actualizado.

**Criterios de aceptación**
1. Crear un producto con nombre, precio y stock lo persiste y lo devuelve en el listado (201 y aparece en el GET).
2. Editar y eliminar un producto propio funciona; un producto de otra cooperativa responde 404.
3. Datos inválidos (campos faltantes o stock negativo) responden 400.

**Estimación:** M

## HU3 — Pedido del comprador con control de stock (RF3)

**Como** comprador, **quiero** armar un pedido y confirmarlo, **para** comprar productos sin superar el stock disponible.

**Criterios de aceptación**
1. Al confirmar un pedido válido se crea con estado `recibido` y se descuenta del stock la cantidad pedida.
2. El comprador lista los productos de una cooperativa con su precio y el stock disponible.
3. Si una cantidad supera el stock, o dos pedidos simultáneos compiten por la última unidad, se responde 409 sin sobrevender: en la concurrencia se crea uno y el otro responde 409.
4. Si un ítem es de un producto inexistente o de otra cooperativa, responde 404; todos los ítems de un pedido deben ser de la misma cooperativa.
5. Un pedido sin ítems o con cantidades no positivas responde 400.

**Estimación:** L

## HU4 — Cambio de estado del pedido (RF4)

**Como** cooperativa, **quiero** cambiar el estado de un pedido de `recibido` a `preparado` y luego a `entregado`, **para** gestionar la preparación y la entrega.

**Criterios de aceptación**
1. La cooperativa avanza el estado en orden `recibido → preparado → entregado` (200).
2. Una transición no permitida (saltar un estado, retroceder o repetirlo) responde 409 y no cambia el estado; un estado inexistente responde 400
3. Un pedido de otra cooperativa responde 404.
4. Cada cambio de estado queda registrado con fecha y hora.

**Estimación:** M

## HU5 — Panel de ventas por producto y por mes (RF5)

**Como** cooperativa, **quiero** ver un panel con las ventas por producto y por mes, **para** entender cómo se venden mis productos.

**Criterios de aceptación**
1. Se considera venta a todo pedido confirmado, en cualquier estado (`recibido`, `preparado` o `entregado`); el panel devuelve por producto la cantidad y el monto total vendido.
2. El panel agrupa las ventas por mes.
3. El panel incluye solo productos y pedidos de la cooperativa autenticada.
4. Si no hay ventas, el panel devuelve una lista vacía.

**Estimación:** M

## Notas técnicas

- Datos de ejemplo: la base debe tener cargados al menos una cooperativa y un comprador (sin pantalla de registro).
- Las pantallas deben funcionar bien en celular.

## Equipo y roles

| Persona | Rol(es) | Herramienta de IA principal |
|---|---|---|
| Maxi | Product owner y revisión de todo; dirige a los agentes de IA, que cumplen los roles de tech lead, back, front, QA, DevOps y bitácora (ver `.agents/skills/`) | opencode |

## Backlog priorizado

Tablero: https://github.com/users/MaxxyGuti3rr3z/projects/1/views/1

| # | Historia (link al issue) | Estimación | Responsable | Sprint |
|---|---|---|---|---|
| 1 | HU1 · Login con roles (#LINK) | M | agente backend | 1 |
| 2 | HU2 · ABM de productos (#LINK) | M | agente backend | 1 |
| 3 | HU3 · Pedido con control de stock (#LINK) | L | agente backend | 2 |
| 4 | HU4 · Estados del pedido (#LINK) | M | agente backend | 2 |
| 5 | HU5 · Panel de ventas (#LINK) | M | agente backend | 2 |
| 6 | Frontend mínimo (#LINK, si creaste el issue) | L | agente frontend | 2 |

Orden elegido: HU1, HU2, HU3, HU4, HU5. HU3 va antes que HU4 porque los estados dependen de que existan los pedidos.

## Sprints

- Sprint 1 (07/12): estructura del repo, AGENTS.md, skills, backend mínimo con CI, historias de usuario, contrato OpenAPI, HU1 y HU2.
- Sprint 2 (08/12): HU3, HU4 y HU5, y frontend (login, catálogo, pedidos, estados y ventas).
- Sprint 3 (09/12): README, documentación, video de demo técnica y entrega.

## Acuerdos del equipo

- Ramas: feature/<issue>-<nombre>
- Todo PR lo revisa el agente tech-lead y lo verifica el CI; no hay otra persona en el equipo
- Nadie mergea con el pipeline en rojo
- El contrato es docs/openapi.yaml: si un endpoint cambia, se actualiza en el mismo PR
- Seguimiento: revisión propia al cierre de cada historia, con registro en la bitácora

## Riesgos y cómo los manejamos

| Riesgo | Qué hacemos si pasa |
|---|---|
| Una dependencia que no compila en otra máquina (pasó con better-sqlite3) | Usar dependencias sin build nativo (node:sqlite) y verificar con npm ci desde cero |
| El modelo gratuito se queda sin cuota a mitad de tarea (pasó) | Dividir los pedidos en tandas, commitear seguido y cambiar de modelo |
| El contrato y el código se desalinean (pasó) | Que el contrato viaje en el mismo PR que el código y que el tech-lead lo verifique |
| Ramas largas y conflictos de merge (pasó en HU5) | Partir siempre desde main actualizado y mergear historias chicas |
| Falta de tiempo antes de la entrega | Priorizar README, bitácora y CI en verde sobre el pulido de pantallas |
