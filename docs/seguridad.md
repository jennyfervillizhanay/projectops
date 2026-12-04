# Seguridad y operación

## Permisos

| Operación | Administración | PMO | Jefe de proyecto | Consulta |
| --- | --- | --- | --- | --- |
| Leer portafolio y exportar CSV | Sí | Sí | Sí | Sí |
| Crear proyectos | Sí | Sí | Solo propios | No |
| Editar planificación, presupuesto, hitos, recursos y RACI | Sí | Sí | Solo proyectos propios | No |
| Guardar líneas base e informes | Sí | Sí | Solo propios | No |
| Solicitar cambios | Sí | Sí | Solo propios | No |
| Aprobar o rechazar cambios | Sí | Sí | No | No |

La API no permite modificar roles ni contraseñas desde el cliente. El directorio muestra los permisos vigentes. La carga inicial es exclusivamente de demostración; no incorpora alta pública, correo ni recuperación de acceso.

## Controles incorporados

BCrypt con coste 12; credenciales en variables de entorno; sesión de servidor de 30 minutos; CSRF; cookies HttpOnly y SameSite Strict; consultas parametrizadas; Bean Validation; límites de tamaño de campos; integridad relacional; restricciones de fechas e importes; control de concurrencia en proyectos y bloqueos para dependencias/capacidad. Se limita el acceso a 20 intentos de inicio de sesión por minuto y dirección remota, con memoria acotada. Los eventos de modificaciones relevantes se guardan en la auditoría.

El frontend usa el mismo origen y no se habilita CORS para orígenes externos. Nginx sirve una política CSP, evita el enmarcado y no revela su versión. Las exportaciones CSV escapan comillas y neutralizan prefijos de fórmulas. No se admiten importaciones ni cargas de archivos. Ninguna clave de base de datos se incorpora al bundle del navegador.

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `DATABASE_PASSWORD` | Secreto de PostgreSQL, requerido. |
| `DEMO_PASSWORD` | Secreto inicial de los usuarios sintéticos, al menos 12 caracteres. Solo se usa al crear la carga inicial. |
| `COOKIE_SECURE` | `false` para HTTP local; `true` para una instalación con HTTPS. |
| `DATABASE_URL` | URL JDBC. Compose la configura usando el servicio `db`. |
| `DATABASE_USER` | Usuario JDBC; por defecto `projectops`. |
| `TEST_DATABASE_URL` | Base aislada para las pruebas de integración. Nunca debe apuntar a datos de uso. |
| `API_TARGET` | Destino de la API para el proxy de desarrollo de Vite. |

`python3 scripts/local.py init` genera secretos aleatorios en `.env`, sin sustituir un archivo existente. El archivo queda excluido de Git y de los contextos Docker. Cambiar `DEMO_PASSWORD` después de la carga no rota las contraseñas existentes.

## Antes de exponer una instalación

Se debe configurar HTTPS, `COOKIE_SECURE=true`, credenciales individuales y un procedimiento de aprovisionamiento y recuperación; separar usuarios de migración y ejecución con privilegios mínimos; definir copias de seguridad y probar restauraciones; configurar observabilidad y retención; revisar accesos a datos y requisitos legales. Los puertos de Compose se publican solo en loopback. El limitador de acceso es de una instancia; en un despliegue distribuido requiere estado compartido y un proxy de confianza.

La lectura del espacio devuelve el conjunto de datos sintéticos completo. Un despliegue con grandes volúmenes o aislamiento entre organizaciones necesitaría paginación, límites por organización y permisos de lectura más específicos. Esta entrega no afirma haber verificado un despliegue de producción.


## Preferencias y recuperación local

Los favoritos son una preferencia personal. Cualquier persona autenticada puede guardar y retirar sus propios favoritos, incluidas las cuentas de consulta; la API utiliza la identidad de la sesión, sin aceptar un identificador de otra persona.

El restablecimiento local se ejecuta con `python3 scripts/local.py reset-password`. Solicita el usuario y dos veces la contraseña mediante entrada oculta, exige entre 12 caracteres y 72 bytes, transmite el secreto al contenedor mediante variables de entorno de la ejecución puntual y utiliza SQL parametrizado con BCrypt. No lo incorpora a los argumentos de shell, a logs ni a archivos versionados. La API se reinicia al terminar para invalidar sesiones. Esta operación requiere acceso al Docker local y no se expone por HTTP. La nueva contraseña no se escribe en `.env`; `DEMO_PASSWORD` sigue siendo el secreto de la carga inicial, no un registro actualizado de todas las contraseñas.

Para consultar las credenciales iniciales, abre el archivo `.env` local y busca `DEMO_PASSWORD`; el usuario administrador es `admin`. No compartas ese archivo ni lo añadas a Git.
