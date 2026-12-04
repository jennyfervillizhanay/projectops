# Indicadores y criterios de cálculo

Todos los importes son EUR, las fechas usan días naturales y el día actual se obtiene en el servidor con `Europe/Madrid`. Los valores mostrados están redondeados; los cálculos conservan precisión hasta su presentación.

| Indicador | Fórmula y alcance |
| --- | --- |
| Proyectos activos | Número con estado `EN_CURSO` o `EN_RIESGO`. Pausados y planificados se presentan por separado en la distribución. |
| Proyectos finalizados | Número con estado `FINALIZADO`. |
| Avance real del proyecto | Σ(avance de tarea × esfuerzo estimado) / Σ(esfuerzo). Sin tareas: 0 %. Todas las tareas, incluidas las subtareas, tienen esfuerzo propio; el padre no es un subtotal. |
| Avance real del portafolio | Media aritmética del avance de los proyectos que cumplen los filtros. Cada proyecto pesa lo mismo. |
| Avance planificado de una tarea | `100 × (días desde inicio hasta hoy, ambos incluidos) / (días entre inicio y fin, ambos incluidos)`, acotado entre 0 y 100. |
| Avance planificado del proyecto | Media de avances planificados de tareas de la última línea base, ponderada por su esfuerzo capturado. Si no hay línea base se usa el plan actual; si no hay tareas se usan las fechas del proyecto. |
| Avance planificado del portafolio | Media aritmética de los avances planificados de proyectos filtrados. |
| Desviación de avance | Real − planificado, en puntos porcentuales. Un valor negativo indica retraso respecto de la línea base. |
| Hitos completados | Número con `completed = true`, sobre el total de hitos del portafolio filtrado. |
| Hitos vencidos | Fecha comprometida anterior a hoy y sin completar. Un hito de hoy todavía no se considera vencido. |
| Cumplimiento de plazos | Hitos completados con fecha anterior a hoy / total de hitos con fecha anterior a hoy × 100. Sin hitos vencidos por fecha: 0 %. Es un indicador de cumplimiento a fecha de consulta; no mide la puntualidad histórica de la entrega. |
| Desviación presupuestaria | `(gasto ejecutado − presupuesto aprobado actual) / presupuesto aprobado actual × 100`. Negativo: queda presupuesto por ejecutar. Con presupuesto cero: 0 % por convención; el gasto absoluto permanece visible. |
| Saldo disponible | Presupuesto aprobado actual − gasto ejecutado. Puede ser negativo. |
| Presupuesto ejecutado | Gasto ejecutado / presupuesto aprobado × 100. Sin presupuesto: 0 %. |
| Utilización actual de un recurso | Horas semanales asignadas en el día de consulta / capacidad semanal × 100. |
| Utilización total | Suma de horas semanales asignadas actualmente / suma de capacidades semanales × 100. |
| Mapa semanal de carga | Máximo de horas simultáneas de cada recurso en el intervalo de siete días, dividido por su capacidad. No representa horas totales consumidas durante esos siete días. |
| Sobreasignación | Pico de horas semanales simultáneas superior a la capacidad del recurso, considerando inclusivos los extremos de las asignaciones. |

La curva de la vista general representa la evolución matemática de la última planificación base. La línea discontinua representa el avance real **actual**, no una serie histórica inventada. No se calcula valor ganado ni se estima coste a finalización.

Los filtros globales delimitan proyectos por su responsable, departamento, proyecto, prioridad, estado, texto y solapamiento del periodo del proyecto. Los indicadores y registros relacionados se calculan sobre ese conjunto. Los hitos tienen además su propio filtro de completados, pendientes y vencidos; el directorio incorpora búsqueda de personas y roles.


## Salud del proyecto

La salud se calcula al consultar la aplicación y no sustituye al estado operativo guardado. Un proyecto finalizado se considera completado. Un proyecto abierto requiere atención si supera el presupuesto, ha vencido, se retrasa más de 20 puntos porcentuales respecto de la línea base o tiene un bloqueo abierto. Se muestra en observación si el retraso supera 10 puntos o si conserva el estado heredado `EN_RIESGO`. En los demás casos se muestra según lo previsto. El estado heredado se conserva para compatibilidad con los registros anteriores; no se usa como única fuente del indicador de salud.

El calendario muestra fechas persistidas como eventos de día completo: intervalos de actividades, hitos y fechas de comités o revisiones. No asigna horas ficticias ni estima duración de reuniones. En la vista mensual se limita el número visible de eventos y se puede abrir el día para consultar el resto.

La disponibilidad semanal es capacidad menos compromiso actual. Un valor negativo representa exceso de compromiso, no capacidad adicional. El mapa por equipos calcula el máximo simultáneo del equipo en cada semana, sin sumar picos individuales de días distintos.
