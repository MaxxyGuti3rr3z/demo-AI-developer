| Tarea | Estimado sin IA | Real con IA | Errores encontrados | Retrabajo | ¿Valió la pena? |
|---|---|---|---|---|---|
| HU1 login con roles | 4h | ~1 h 50 min | 3 (better-sqlite3 no compila, @types/node desalineado, .env.example bloqueado) | 1 migración a node:sqlite | Si ya que reduje enormemente el costo del tiempo |
| Contrato OpenAPI (HU1 y HU2) | 1h | ~40 min (17:15 a 17:53, con revisión) | 0 graves; faltaba GET /cooperativas | 1 ajuste | Puede que si para evitar cometer errores |
| Historias de usuario (HU1 a HU5) | 2h | ~1 h con ajustes (aprox.) | 5 (faltaba catálogo, fecha y hora, definición de venta, casos borde y criterios repetidos) | 1 ajuste del plan | Sinceramente si  |
| HU2 ABM de productos | 10 h | 4h | 4 (contrato sin 400 en DELETE, JSON malformado sin formato Error, precio REAL, endpoints de HU3 adelantados) | 2 ajustes | Evite encontrarme con errores que yo hubiera cometido asi que si |
| HU3 pedidos con stock | 2h | 30 min aprox | 3 (borrado de producto pedido daba 500, orden HU3/HU4 mal planteado, test de concurrencia que no prueba una carrera real) | 1 ajuste (409 al borrar) | Capaz que no seria tan conveniente la IA aqui ya que en si fue algo simple pero eso nos permitio hacer varias pruebas y corregir mi mal planteamiento |
| HU4 estados del pedido | 1h | 15 min | 1 (plan decía 400 y se decidió 409) | 1 ajuste del plan | En esta tarea mas simple si fue mas eficiente la IA |
| HU5 panel de ventas | 1hs | 30 min aprox | 0 de la IA (error propio: rama desactualizada) | 1 resolución de conflicto | Aquí la IA fue más eficiente; yo cometí un error al no actualizar la rama |
| Frontend nivel 1 | 3h | 1h | 1 (lo dejó sin commitear; lo detecté con git status) | 0 | Si priorizamos el tiempo |
| Frontend nivel 2 y producto agotado / editar | 2h | 45 min | 1 (ítems sin nombre por límite del contrato; el hueco de producto agotado y reposición lo detecté yo, no la IA) | 1 ajuste posterior | Si complementamos y encontramos algunos errores 

## Conclusión

- Total aproximado: 26 h estimadas sin IA contra unas 10,5 h reales con IA (estimación propia, incluye revisión).
- Donde más ayudó: tareas repetitivas con un contrato claro (HU4, HU5, frontend), y detectar casos borde que yo hubiera olvidado (HU2).
- Donde menos ayudó: tareas chicas, donde el costo de dirigir y revisar compensa menos (HU3), y problemas de entorno que la IA no veía (better-sqlite3 en Windows).
- Lo que aprendí: la IA acelera la implementación, pero el alcance, el contrato y la verificación los tengo que decidir y comprobar yo.