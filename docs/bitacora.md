# Bitácora de prompts y decisiones

## 2026-12-07 · Estructura del repo y AGENTS.md
- Quién: Maxi
- Que hicimos: organizar un repo vacío para el proyecto y qué reglas poner en el AGENTS.md
- Cómo lo verificamos: el repo quedó subido a GitHub y el AGENTS.md es la base de contexto del agente en opencode

## 2026-12-07 · Agentes del equipo como skills
- Quién: Maxi
- Que hicimos: Creamos las skills para cada rol
- Por qué: cada rol de la guía lo cumple un agente que yo dirijo y reviso

## 2026-12-07 · Backend mínimo y CI (agente devops)
- Quién: Maxi
- Herramienta: opencode (modelo gratuito Hy4 flash), skill devops
- Prompt (resumido): backend Express + TypeScript con GET /health, test con Vitest y Supertest, workflow de CI y .gitignore
- Decisión: 🟢 aceptado (el CI no era idéntico al que yo había propuesto: cambió el nombre del job y la versión de Node, sin impacto)
- Por qué: cumplía lo pedido y la skill devops
- Cómo lo verificamos: repetí npm ci, npm run lint y npm test en mi máquina; check de Actions en GitHub 
- Problema: el modelo gratuito se quedó sin cuota a mitad de la tarea asi que cambiamos de modelo
- Detalle: el agente generó una carpeta .atl/ (registro de skills y caché) que decidímos no subir y puse en .gitignore

## 2026-12-07 · Historias de usuario RF1 a RF5 (agente tech-lead)
- Quién: Maxi
- Herramienta: opencode, skill tech-lead
- Prompt (resumido): convertir RF1 a RF5 en historias con 3 criterios testeables y estimación, sin salirse del brief
- Qué propuso la IA: cinco historias (HU1 a HU5) con criterios alineados a los códigos 400/401/403/404/409; estimó HU3 como L por el control de stock concurrente
- Decisión: 🟡 ajustado
- Por qué: faltaba que el comprador vea el catálogo, el registro de fecha y hora en HU4, la definición de «venta» en HU5, los casos borde de HU3 y había criterios repetidos en HU1; además dejé HU3 en L
- Cómo lo verificamos: revisé que cada criterio se pueda probar con un test 


## 2026-12-07 · Ajuste de las historias de usuario (tech-lead)
- Quién: Maxi
- Herramienta: opencode, skill tech-lead
- Prompt (resumido): aplicar cambios a docs/plan.md: criterios faltantes en HU1, HU3, HU4 y HU5, notas técnicas y plantilla del plan
- Decisión: 🟡 ajustado
- Por qué: faltaba el catálogo para el comprador, el registro de fecha y hora en HU4, la definición de «venta» en HU5 y casos borde de HU3

## 2026-12-07 · Contrato OpenAPI para HU1 y HU2 (backend)
- Quién: Maxi
- Herramienta: opencode, skill backend
- Prompt (resumido): escribir docs/openapi.yaml con login y ABM de productos, sin código
- Qué propuso la IA: 12 decisiones de diseño (Bearer JWT, login con usuario y password, IDs enteros, PUT completo, 204 al borrar, 404 para recursos ajenos, etc.)
- Decisión: 🟡 ajustado
- Por qué: acepté casi todas y pedí agregar GET /cooperativas, para que el comprador pueda elegir una cooperativa, y fijar los campos del esquema Producto 

## 2026-12-07 · HU1: login con roles (backend)
- Quién: Maxi
- Herramienta: opencode, skill backend
- Prompt (resumido): implementar HU1 con SQLite, JWT, bcrypt, middleware de autenticación y de rol, seed y tests
- Qué propuso la IA: createApp(db), POST /auth/login, bcryptjs + JWT con secreto solo desde JWT_SECRET, middleware de auth y de rol, seed idempotente y 15 tests
- Decisión: 🟡 ajustado (migré la base de better-sqlite3 a node:sqlite, ver la entrada siguiente)
- Por qué: cumplía los criterios de HU1 y las reglas del AGENTS.md
- Errores de la IA: además de better-sqlite3, dejó @types/node en ^26 con Node 24 y no pudo escribir .env.example con su herramienta de edición (lo creó por shell)
- Cómo lo verificamos: npm ci, npm run lint y npm test (15/15) desde cero; seed y login probados a mano; tests pasan sin .env; CI en verde en el PR #7
- Revisión de qa y tech-lead: no los usé en HU1
- Tiempo: aprox. 1 h 50 min entre el merge del contrato (17:57) y el commit de HU1 (19:45), reconstruido a partir de los commits

## 2026-12-07 · Error de la IA: better-sqlite3 no compila en Windows
- Quién: Maxi
- Herramienta: opencode, skill backend
- Qué pasó: el agente eligió better-sqlite3, que funcionaba en su entorno pero al correr npm ci en mi Windows falló con error de node-gyp por falta de Visual Studio, y dejó node_modules incompleto
- Decisión: 🟡 pedí migrar a node:sqlite, que viene incluido en Node
- Por qué: evita compilar nada y el README tiene que funcionar en una carpeta limpia, también para quien clone el repo
- Cómo lo verificamos: borré node_modules, npm ci, lint y 15 tests en verde



## 2026-12-07 · HU2: ABM de productos y catálogo para el comprador (backend)
- Quién: Maxi
- Herramienta: opencode, skills backend y tech-lead
- Prompt (resumido): implementar HU2 con tabla productos, endpoints de la cooperativa, lectura para el comprador (GET /cooperativas y productos por cooperativa), seed y tests
- Qué propuso la IA: 6 endpoints según el contrato, aislamiento entre cooperativas en SQL y 27 tests de HU2
- Decisión: 🟡 ajustado
- Por qué: incluí los endpoints del comprador en HU2 aunque el plan los ubicaba en HU3, porque ya estaban en el contrato; agregué el 400 de DELETE al OpenAPI porque el código lo devolvía y el contrato no lo documentaba
- Revisión de tech-lead: cambios pedidos. Faltaban bitácora e impacto y el commit; observó que un JSON malformado no devolvía el formato Error (corregido, con 3 tests nuevos), que el precio como REAL acumula redondeo y que los endpoints del comprador son de HU3
- Decisión sobre el precio:REAL con totales redondeados a 2 decimales; centavos enteros queda como mejora
- Cómo lo verificamos: lint, 45/45 tests y seed idempotente; prueba manual con login, listado, alta y 403 del comprador
- Tiempo: inicio aprox. 20:00, fin 22:30.


## 2026-12-07 · HU3: pedidos con control de stock (backend)
- Quién: Maxi
- Herramienta: opencode, skills backend, qa y tech-lead
- Prompt (resumido): agregar POST /pedidos al contrato y luego implementarlo con tablas pedidos y pedido_items, transacción con descuento condicional de stock y tests
- Qué propuso la IA: contrato y código en un mismo paso; pedido creado en estado recibido con precio unitario congelado, rollback y 409 si falta stock, total redondeado a 2 decimales y 15 tests nuevos (60 en total)
- Decisión: 🟡 ajustado
- Por qué: HU3 va antes que HU4 porque los estados dependen de que existan los pedidos (corregí el orden que figuraba en el plan); el agente detectó que borrar un producto ya pedido daba 500 y lo resolví como 409 con su test y su respuesta en el contrato
- Limitación honesta: el test de concurrencia con Promise.all no prueba una carrera real, porque node:sqlite es síncrono; lo que protege de la sobreventa es el UPDATE condicional (stock >= cantidad) dentro de la transacción
- Revisión de qa y tech-lead: sin observaciones
- Cómo lo verificamos: npm ci, lint y tests desde cero; prueba manual: pedido válido (201, total 5000), 409 sin cambios de stock y rollback de un pedido con dos ítems donde falla el segundo
- Problema de entorno: npm ci falló una vez con EPERM por esbuild.exe en uso por otro proceso; cerré el proceso y reinstalé
- Tiempo: inicio 23:00, fin 23:30.

## 2026-12-08 · HU4: estados del pedido y listado de pedidos (backend)
- Quién: Maxi
- Herramienta: opencode, skills backend, qa y tech-lead
- Prompt (resumido): contrato primero (GET /pedidos y PATCH /pedidos/{id}/estado) y luego código con UPDATE condicional y tests
- Qué propuso la IA: transiciones recibido → preparado → entregado, 409 si no está permitida, fechas en preparado_en y entregado_en, migración idempotente para la base existente y 18 tests (79 en total)
- Decisión: 🟡 ajustado
- Por qué: elegí 409 para transición no permitida (400 si el estado no existe), PATCH con { estado }, un GET /pedidos para ambos roles y dos columnas de fecha en lugar de una tabla de historial; actualicé el criterio 2 de HU4 en plan.md porque decía 400
- Nota: el 403 por cooperativa sin cooperativa_id es defensivo e inalcanzable con datos válidos
- Cómo lo verificamos: npm ci, lint y tests desde cero; prueba manual del avance, del 409 al saltar un estado y de las fechas
- Tiempo: inicio 00:07, 00:19.



## 2026-12-08 · HU5: panel de ventas por producto y por mes (backend)
- Quién: Maxi
- Herramienta: opencode, skills backend, qa y tech-lead
- Prompt (resumido): contrato primero (GET /ventas) y luego código con agregaciones SQL y tests
- Qué propuso la IA: dos consultas con GROUP BY (por producto y por mes), suma con el precio unitario congelado de cada pedido, montos redondeados a 2 decimales, lista vacía sin ventas y 7 tests (86 en total)
- Decisión: 🟡 ajustado
- Por qué: definí que una venta es todo pedido confirmado en cualquier estado; mi rama quedó desactualizada respecto de main y hubo un conflicto de merge en el contrato, que se resolvió conservando los dos lados
- Limitación conocida: el mes se calcula en UTC, así que un pedido hecho de noche a fin de mes puede caer en el mes siguiente
- Cómo lo verificamos: npm ci, lint y tests desde cero; prueba manual de GET /ventas con un pedido entregado; 403 con el token del comprador
- Tiempo: inicio 00:23, fin 00:50


## 2026-12-09 · Productos agotados y edición de stock (frontend)
- Quién: Maxi
- Herramienta: opencode, skill frontend
- Qué detecté: el comprador podía pedir productos sin stock y recibir un 409, y la cooperativa no podía reponer stock desde la pantalla, solo creando un producto duplicado
- Decisión: 🟢 mostrar «Agotado» y bloquear el contador en el frontend (el 409 del backend se mantiene como defensa real), y agregar «Editar» con el PUT existente; el nombre único por cooperativa queda como próximo paso
- Por qué: es parte de RF2 y RF3, no cambia el contrato y es poco costoso; el duplicado exige tocar backend, contrato y tests y no era necesario para reponer stock
- Cómo lo verificamos: tests nuevos, y prueba manual dejando un producto en stock 0 y reponiéndolo
- Tiempo: inicio 19:30 fin 20:10