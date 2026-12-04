# Arquitectura y modelo de datos

ProjectOps es un monolito modular con una SPA independiente. React organiza la navegación, formularios, visualización y estado de la sesión. Spring Boot concentra las reglas de negocio y autorización. PostgreSQL es la única fuente de datos empresariales. Las preferencias personales se guardan en PostgreSQL; el navegador conserva un respaldo del tema para el acceso sin sesión. Los datos de perfil privados se consultan mediante endpoints propios.

```mermaid
flowchart LR
    A[React · TypeScript] -->|HTTP mismo origen · sesión y CSRF| B[Nginx]
    B --> C[Spring Security]
    C --> D[Controladores HTTP]
    D --> E[Servicios de proyectos, planificación y recursos]
    E --> F[JdbcTemplate · SQL parametrizado]
    F --> G[(PostgreSQL)]
    H[Flyway] --> G
```

## Decisiones

- Java 21 en contenedores: versión LTS compatible con Spring Boot 3.5.16; evita depender del Java instalado en el equipo anfitrión. [Requisitos de Spring Boot](https://docs.spring.io/spring-boot/3.5/system-requirements.html).
- React 19, Vite 7 y TypeScript estricto. Se mantienen los elementos solicitados del stack.
- JDBC en lugar de un ORM: las consultas agregadas de portafolio y la captura de líneas base se expresan directamente con SQL parametrizado. Transacciones en servicios.
- Sesiones de servidor con Spring Security: cookie HttpOnly, SameSite Strict, caducidad de 30 minutos y protección CSRF. Sin tokens en localStorage.
- Los permisos se verifican en el filtro HTTP, en métodos de servicio y en el ámbito de cada proyecto. Todas las personas autenticadas leen el portafolio; el jefe de proyecto solo modifica los proyectos de su responsabilidad. Las decisiones de cambio se reservan a PMO y administración.
- Edición de proyectos con versión optimista para detectar actualizaciones concurrentes. La creación de dependencias y edición de tareas bloquean la fila del proyecto; las asignaciones bloquean el recurso para serializar el cálculo de capacidad.
- Las líneas base capturan fechas, esfuerzo y presupuesto; conservar una línea base no altera la planificación actual.
- La EDT admite una raíz y un nivel de subtareas. La jerarquía se valida en el servicio y con claves foráneas que impiden padres de otro proyecto.
- El arranque incorpora una carga sintética solo cuando la tabla de usuarios está vacía. Todos los usuarios de demostración reciben el hash BCrypt del secreto configurado para esa instalación.

## Estructura

| Ruta | Responsabilidad |
| --- | --- |
| `frontend/src/pages` | Vistas de los nueve módulos y acceso |
| `frontend/src/components` | Identidad, formularios, diálogo, detalle y navegación |
| `frontend/src/lib` | Contratos, transporte HTTP y fórmulas |
| `backend/.../project` | Proyectos, cierre, RACI, líneas base e informes |
| `backend/.../planning` | Actividades, EDT, dependencias, hitos y decisiones |
| `backend/.../resource` | Asignaciones y sobreasignaciones |
| `backend/.../config` | Seguridad y carga sintética |
| `backend/.../shared` | Reglas comunes, consulta del espacio y errores |
| `backend/src/main/resources/db/migration` | Esquema versionado e integridad |

## Relaciones

```mermaid
erDiagram
    departments ||--o{ users : agrupa
    roles ||--o{ users : autoriza
    users ||--o{ projects : dirige
    departments ||--o{ projects : patrocina
    projects ||--o{ phases : contiene
    projects ||--o{ tasks : desglosa
    phases ||--o{ tasks : organiza
    tasks o|--o{ tasks : padre_EDT
    tasks ||--o{ dependencies : precede
    tasks ||--o{ dependencies : sucede
    projects ||--o{ milestones : compromete
    users ||--o| resources : representa
    resources ||--o{ assignments : participa
    projects ||--o{ assignments : necesita
    projects ||--o{ raci : responsabiliza
    users ||--o{ raci : asume
    projects ||--|| budgets : controla
    projects ||--o{ baselines : captura
    baselines ||--o{ baseline_tasks : conserva
    tasks ||--o{ baseline_tasks : referencia
    projects ||--o{ change_requests : revisa
    projects ||--o{ status_reports : informa
```

El presupuesto aprobado y el gasto ejecutado se mantienen en la entidad `budgets`, con relación uno a uno al proyecto, tipos decimales y restricciones no negativas. La auditoría es un registro de aplicación de solo inserción a través de la API; no constituye un registro inmutable frente a administradores de la base de datos.

## Reglas y límites

Las dependencias son fin a inicio sin retardos. Se rechazan ciclos, relaciones entre proyectos y sucesoras que comienzan antes o el mismo día que termina su predecesora. Las tareas y los hitos deben estar dentro del periodo del proyecto. El cierre exige el 100 % de todas las tareas y todos los hitos completados.

Una sobreasignación se calcula con eventos de inicio y fin, nunca sumando indiscriminadamente periodos que no coinciden. El máximo simultáneo se compara con la capacidad semanal; solo se permite la excepción mediante confirmación explícita que queda auditada. La asignación es constante en horas por semana durante su periodo.

Las decisiones de cambio registran aprobación o rechazo. La aplicación del cambio se realiza desde la ficha o el Gantt y pasa las mismas validaciones que cualquier edición. No hay un motor automático que replanifique sucesoras ni cálculo de ruta crítica.


## Experiencia de espacio de trabajo

La migración V5 incorpora estados y prioridad de tareas, fechas reales, programa y objetivo estratégico del proyecto, entradas de gobernanza, impactos de cambios y favoritos personales. Las migraciones anteriores se conservan sin reescribirlas.

`governance_entries` es un registro tipado de riesgos, bloqueos, decisiones, comités y revisiones; comparte responsable, contexto, impacto y fecha. No integra un motor especializado de riesgos ni invitaciones de calendario. `favorites` relaciona a la persona autenticada con sus proyectos guardados. Las preferencias de tema, navegación contraída y grupos cerrados son ajustes de interfaz almacenados en el navegador.

El Kanban valida las transiciones en `TaskWorkflowService`. Pendiente puede pasar a ejecución o bloqueo; ejecución admite revisión, bloqueo, retorno a pendiente y finalización; revisión admite ejecución, bloqueo o finalización; bloqueo debe volver a pendiente o ejecución; una tarea completada puede reabrirse en ejecución si el proyecto sigue abierto. La finalización por el tablero exige que todas las predecesoras estén completas. Los cambios de estado registran fechas reales de inicio/finalización, avance y auditoría en una transacción. La edición manual del porcentaje mantiene sincronizado el estado; no inventa fechas reales históricas.

La ficha del proyecto tiene una URL `/proyectos/:id`. El drawer permite consultas rápidas. Planificación, EDT, actividades, equipo, RACI, presupuesto, hitos, dependencias, cambios, decisiones y actividad se muestran en pestañas separadas. La planificación conserva controles del servidor para fechas, dependencias, líneas base y cierre.

## Cuenta y exportaciones

El módulo `account` concentra el perfil, las preferencias, la fotografía y el cambio de contraseña. El acceso se resuelve desde Authentication, la edición es transaccional y la auditoría omite información de contacto y secretos. Spring Security mantiene un registro de sesiones para invalidarlas al cambiar la contraseña.

`ActionMenu` reutiliza Popover API para situar las acciones en la capa superior, fuera del overflow de tarjetas y tablas; mantiene superficies neutras y navegación por teclado. `reportData.ts` selecciona y tipa los datos de exportación. `exportReport.ts` crea PDF mediante jsPDF/AutoTable y XLSX mediante ExcelJS, con importaciones dinámicas. `ExportMenu` centraliza formatos, estado de generación y errores. Los controles CSV duplicados de informes y presupuestos se han retirado.
