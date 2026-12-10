<p align="left"><img src="frontend/public/symbol.svg" alt="ProjectOps" width="64"></p>

# ProjectOps

**Gestión de proyectos y portafolios para la PMO IT.**

[![Verificación ProjectOps](https://github.com/jennyfervillizhanay/projectops/actions/workflows/ci.yml/badge.svg)](https://github.com/jennyfervillizhanay/projectops/actions/workflows/ci.yml)

ProjectOps centraliza la planificación, coordinación y seguimiento de proyectos tecnológicos. Conecta el estado del portafolio con sus actividades, responsables, capacidad, compromisos y presupuesto, evitando que cada decisión dependa de una hoja de cálculo diferente.

La aplicación está en español de España, con importes en euros y fechas en `Europe/Madrid`. El portafolio inicial es íntegramente sintético: migración cloud, portal web, infraestructura, ERP, transformación digital y analítica.

![Vista general de ProjectOps](docs/vista-general.png)

## Funcionalidades

- Navegación jerárquica contraíble: vista general, portafolio, proyectos, tareas, planificación, calendario, capacidad, hitos, presupuestos, cambios, seguimiento, decisiones, riesgos, comités, informes, favoritos y configuración.
- Espacio independiente por proyecto, con doce pestañas y panel de consulta rápida.
- Portafolio en tarjetas, tabla, Kanban y cronograma; ordenación por prioridad, nombre o fecha y agrupación por departamento o programa.
- Objetivo estratégico y programa editables; salud calculada separadamente del estado registrado.
- Kanban de cinco estados con arrastre persistente, edición lateral y transiciones validadas por el servidor.
- Calendario diario, semanal, mensual y de agenda con actividades, hitos, comités y revisiones persistidos; todos los eventos son de día completo.
- Registro de decisiones, riesgos, bloqueos y comités, con contexto, alternativas, impacto, responsable, fecha y resolución.
- Búsqueda global y paleta Cmd/Ctrl + K; favoritos personales guardados en PostgreSQL.
- Creación y edición de proyectos, fases del ciclo de vida, asignación de responsable y cierre validado.
- EDT de dos niveles, actividades con esfuerzo y avance, Gantt con desplazamiento de barras y escala ajustable.
- Dependencias fin a inicio, detección de ciclos y validación de fechas en el servidor.
- Captura de líneas base con fechas, tareas, esfuerzo y presupuesto; comparación con la ejecución actual.
- Matriz RACI con un único responsable final por proyecto.
- Capacidad semanal, asignaciones por periodo, mapa de carga y detección de sobreasignaciones con excepción explícita auditada.
- Hitos con estado, fecha y filtro de vencimiento; alertas de compromisos pendientes.
- Presupuesto aprobado, gasto ejecutado, saldo y desviación; comparación de presupuesto actual con la línea base.
- Solicitudes de cambio con impactos en alcance, plazo y presupuesto, responsable y resolución por PMO o administración.
- Informes de estado persistentes, exportaciones PDF, XLSX y CSV e historial de modificaciones.
- Filtros de portafolio por responsable, departamento, proyecto, prioridad, estado, periodo y texto. Búsqueda en el directorio y filtros propios de hitos.
- Perfil personal con fotografía validada, datos de contacto y cambio de contraseña con verificación de la actual e invalidación de sesiones.
- Preferencias personales de apariencia, navegación y avisos persistidas en PostgreSQL; administración y directorio restringidos a administración y PMO.
- Sesiones, cuatro roles y permisos reales en el backend. Temas claro y oscuro, diseño adaptable y navegación por teclado.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Interfaz | React 19, TypeScript estricto, Vite 7, React Router |
| Visualización | Recharts, Lucide, Geist alojada localmente, símbolo SVG de cuatro piezas y variantes corporativas |
| API y seguridad | Java 21, Spring Boot 3.5.16, Spring Security, Bean Validation |
| Persistencia | PostgreSQL 17, Spring JDBC, Flyway |
| Ejecución | Docker Compose, Nginx sin privilegios |
| Verificación | JUnit 5, Spring Boot Test, MockMvc, Playwright, ESLint, TypeScript, Spotless |
| CI | GitHub Actions |

Se conserva el stack solicitado. JDBC y Nginx complementan la implementación; no sustituyen Java, PostgreSQL ni Flyway. Java 21 se ejecuta en contenedores para mantener un entorno reproducible.

## Ejecución local

Requisitos: Docker con Compose y Python 3. Para desarrollar el frontend o ejecutar Playwright, Node.js 24 y npm.

```bash
python3 scripts/local.py init
docker compose up -d --build
```

Abre **http://localhost:5188**. Los servicios se publican solo en el equipo local:

| Servicio | Dirección |
| --- | --- |
| Aplicación | http://localhost:5188 |
| API | http://localhost:8088/api |
| Salud de la API | http://localhost:8088/actuator/health |
| PostgreSQL | localhost:5448 |

La carga inicial se crea una sola vez cuando no existen usuarios. La base de datos se conserva en un volumen Docker. Detener los servicios con `docker compose down` conserva el volumen.

### Acceso de demostración

La contraseña se genera en el archivo local `.env`, en `DEMO_PASSWORD`. No se versiona ni hay una contraseña universal en el código.

| Usuario | Rol |
| --- | --- |
| `admin` | Administración |
| `pmo` | Responsable de PMO |
| `manager` | Jefe de proyecto: Diego Santos |
| `consulta` | Lectura: Lucía Romero |
| `ana`, `marcos`, `sara`, `pablo` | Otros jefes de proyecto sintéticos |

Todos los usuarios de esta instalación de demostración reciben inicialmente la misma contraseña generada. Cambiar la variable después de la carga no cambia el hash existente. Consulta las condiciones para una instalación real en [Seguridad y operación](docs/seguridad.md).

### Desarrollo de la interfaz

```bash
cd frontend
npm ci
npm run dev -- --port 5178
```

La interfaz se abre en http://localhost:5178 y usa la API local del puerto 8088. `API_TARGET` permite cambiar el destino del proxy.

## Pruebas y compilación

```bash
cd frontend
npm ci
npm run format:check
npm run test:unit
npm run lint
npm run build
npx playwright install chromium
cd ..
python3 scripts/local.py test-java
python3 scripts/local.py test-e2e
python3 scripts/local.py test-visual
python3 scripts/local.py test-access
```

Los scripts de pruebas crean bases PostgreSQL de nombre único, independientes del portafolio de demostración, y las eliminan al finalizar. La suite Java incluye ocho pruebas de reglas y treinta y una pruebas de integración/API: permisos, sesión real con BCrypt, CSRF, ciclos, capacidad, límites temporales, líneas base, avance ponderado y creación/cierre de un proyecto.

Tres pruebas unitarias adicionales verifican las fórmulas del frontend, periodos disjuntos y conservación de líneas base.

Los trece escenarios de Playwright verifican navegación, filtros, tema, exportación, acceso de consulta, persistencia, arrastre de Gantt y Kanban, favoritos, paleta de comandos, decisiones y ciclo desde creación hasta cierre. La suite visual recorre las diecinueve rutas a 1920, 1440, 1280, 768 y 390 píxeles, en ambos temas (diez escenarios y 190 comprobaciones de pantalla). También se comprueban perfil y fotografía, contraseña y sesiones, preferencias personales, exportaciones PDF/XLSX/CSV con filtros y 38 análisis axe-core (19 rutas en ambos temas) con las reglas WCAG 2 A/AA, 2.1 A/AA y 2.2 AA disponibles. Esto no constituye una certificación completa de conformidad. Se comprueba además el reflujo en un área de 720 × 450 CSS px. Sus capturas corresponden a la aplicación real con datos sintéticos. La comprobación `test-access` verifica además el restablecimiento local real con una contraseña temporal, conservando el rol de consulta. Los informes de errores y trazas están excluidos de Git.

Para trabajar sin Docker en el backend se necesita Maven 3.9 y Java 21. Define `DATABASE_URL`, `DATABASE_PASSWORD` y `DEMO_PASSWORD`; para integración, `TEST_DATABASE_URL` debe apuntar a una base temporal independiente.

```bash
cd backend
mvn verify
mvn spring-boot:run
```

Sin `TEST_DATABASE_URL` se omiten las pruebas de integración y se ejecutan las unitarias. El script local y CI establecen esa variable para ejecutar la suite completa.

### Integración continua

El workflow comprueba Java con PostgreSQL real, lint, tipos, compilación frontend, auditoría de dependencias de ejecución y Playwright. Conserva informes de fallo como artefactos de CI. Las compilaciones Docker también ejecutan sus comprobaciones. El resultado alojado de GitHub Actions requiere que el repositorio esté publicado y que termine su ejecución.

## Arquitectura

```mermaid
flowchart LR
    Browser[React · TypeScript · Recharts] --> Web[Nginx · mismo origen]
    Web --> API[Spring Boot · seguridad y servicios]
    API --> DB[(PostgreSQL)]
    Migration[Flyway] --> DB
```

El backend es un monolito modular organizado por proyectos, planificación y recursos. Los controladores traducen HTTP, los servicios validan reglas y permisos, y JDBC ejecuta consultas parametrizadas en transacciones. El estado empresarial se conserva en PostgreSQL.

- [Arquitectura, modelo de datos y decisiones](docs/arquitectura.md)
- [Fórmulas de indicadores](docs/indicadores.md)
- [Seguridad, variables y operación](docs/seguridad.md)
- [Identidad y sistema de diseño](docs/diseno.md)

## Planificación y capacidad

![Gantt de actividades](docs/planificacion.png)

![Mapa de capacidad](docs/recursos.png)

![Vista general oscura](docs/vista-general-oscuro.png)

![Portafolio](docs/portafolio.png)

![Kanban de tareas](docs/kanban.png)

![Calendario](docs/calendario.png)

![Espacio individual de proyecto](docs/proyecto.png)

![Gobernanza](docs/gobernanza.png)

![Acceso claro](docs/acceso.png)

![Acceso oscuro](docs/acceso-oscuro.png)

![Perfil personal](docs/perfil.png)

## Integraciones y límites

La aplicación usa su API propia, PostgreSQL y exportaciones PDF, XLSX y CSV. El menú Exportar descarga datos del módulo con el ámbito y los filtros vigentes. Los PDF se construyen con texto y tablas, no con capturas del dashboard. Los XLSX incluyen tablas filtrables, paneles inmovilizados, fechas e importes numéricos y fórmulas de totales. Las bibliotecas de exportación se cargan bajo demanda. Hay [ejemplos de portafolio filtrado](docs/ejemplos/) generados con datos sintéticos. Los comités y revisiones son registros internos; el calendario no envía invitaciones ni se sincroniza con servicios externos. No conecta con Jira, correo, calendarios externos ni proveedores de identidad. Las solicitudes de cambio registran la decisión; el jefe de proyecto aplica después la modificación con las validaciones habituales.

El Gantt admite desplazamiento de fechas y edición, con dependencias fin a inicio. No incorpora ruta crítica, retardos, calendarios laborales, replanificación automática ni EDT de profundidad arbitraria. El seguimiento presupuestario registra importes del proyecto; no es un sistema contable de facturas ni calcula valor ganado. El cumplimiento de plazos es una fotografía del estado actual; no registra fechas reales de aceptación para reconstruir puntualidad histórica.

El directorio administrativo muestra usuarios y roles; no implementa altas, recuperación por correo ni cambio de rol desde la interfaz. Mi perfil permite editar los datos propios, cargar, sustituir y eliminar una fotografía PNG/JPEG y cambiar la contraseña verificando la actual. La recuperación de acceso sin sesión sigue siendo administrativa y local. El restablecimiento local se realiza con `python3 scripts/local.py reset-password`: solicita la nueva contraseña sin mostrarla, almacena su hash BCrypt y reinicia la API para invalidar sesiones. No sustituye una política de aprovisionamiento empresarial. Es una instalación de una organización, con lectura compartida del portafolio y carga inicial de demostración. Antes de producción deben resolverse aprovisionamiento de usuarios, HTTPS, copias de seguridad verificadas, observabilidad y privilegios mínimos de base de datos. No se incluye una licencia sin decisión del titular.
