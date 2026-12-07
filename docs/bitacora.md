# Bitácora de prompts y decisiones

## 2026-12-07 · Estructura del repo y AGENTS.md
- Quién: yo
- Que hicimos: organizar un repo vacío para el proyecto y qué reglas poner en el AGENTS.md
- Cómo lo verificamos: el repo quedó subido a GitHub y el AGENTS.md es la base de contexto del agente en opencode

## 2026-12-07 · Agentes del equipo como skills
- Quién: Maxi
- Que hicimos: Creamos las skills para cada rol
- Por qué: cada rol de la guía lo cumple un agente que yo dirijo y reviso

## 2026-12-07 · Backend mínimo y CI (agente devops)
- Quién: yo
- Herramienta: opencode (modelo gratuito Hy4 flash), skill devops
- Prompt (resumido): backend Express + TypeScript con GET /health, test con Vitest y Supertest, workflow de CI y .gitignore
- Decisión: 🟢 aceptado (el CI no era idéntico al que yo había propuesto: cambió el nombre del job y la versión de Node, sin impacto)
- Por qué: cumplía lo pedido y la skill devops
- Cómo lo verificamos: repetí npm ci, npm run lint y npm test en mi máquina; check de Actions en GitHub (COMPLETAR: en verde / falló)
- Problema: el modelo gratuito se quedó sin cuota a mitad de la tarea asi que cambiamos de modelo
- Detalle: el agente generó una carpeta .atl/ (registro de skills y caché) que decidímos no subir y puse en .gitignore

## 2026-12-07 · Historias de usuario RF1 a RF5 (agente tech-lead)
- Quién: yo
- Herramienta: opencode, skill tech-lead
- Prompt (resumido): convertir RF1 a RF5 en historias con 3 criterios testeables y estimación, sin salirse del brief
- Qué propuso la IA: cinco historias (HU1 a HU5) con criterios alineados a los códigos 400/401/403/404/409; estimó HU3 como L por el control de stock concurrente
- Decisión: 🟡 ajustado
- Por qué: faltaba que el comprador vea el catálogo, el registro de fecha y hora en HU4, la definición de «venta» en HU5, los casos borde de HU3 y había criterios repetidos en HU1; además dejé HU3 en L
- Cómo lo verificamos: revisé que cada criterio se pueda probar con un test 