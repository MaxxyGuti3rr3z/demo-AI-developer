| Tarea | Estimado sin IA | Real con IA | Errores encontrados | Retrabajo | ¿Valió la pena? |
|---|---|---|---|---|---|
| HU1 login con roles | 4h | ~1 h 50 min | 3 (better-sqlite3 no compila, @types/node desalineado, .env.example bloqueado) | 1 migración a node:sqlite | Si ya que reduje enormemente el costo del tiempo |
| Contrato OpenAPI (HU1 y HU2) | 1h | ~40 min (17:15 a 17:53, con revisión) | 0 graves; faltaba GET /cooperativas | 1 ajuste | Puede que si para evitar cometer errores |
| Historias de usuario (HU1 a HU5) | 2h | ~1 h con ajustes (aprox.) | 5 (faltaba catálogo, fecha y hora, definición de venta, casos borde y criterios repetidos) | 1 ajuste del plan | Sinceramente si  |
| HU2 ABM de productos | 10 h | 4h | 4 (contrato sin 400 en DELETE, JSON malformado sin formato Error, precio REAL, endpoints de HU3 adelantados) | 2 ajustes | Evite encontrarme con errores que yo hubiera cometido asi que si |