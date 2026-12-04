# Identidad y sistema de diseño

ProjectOps utiliza un símbolo de cuatro piezas geométricas independientes, dispuestas alrededor de un espacio central. La pieza superior es celeste; la izquierda, lavanda; la derecha, rosa; la inferior, violeta suave. El relieve, los bordes suavizados y la iluminación se construyen en SVG, sin imágenes rasterizadas ni dependencias de generación de imágenes.

Los recursos de identidad se encuentran en `frontend/public`: `symbol.svg`, `projectops-light.svg`, `projectops-dark.svg`, `symbol-mono.svg`, `projectops-mono.svg`, `favicon.svg` y `app-icon.svg`. `projectops.svg` conserva una referencia horizontal compatible para usos existentes. Todas las variantes usan la misma geometría.

Los tokens están centralizados en `frontend/src/tokens.css`: superficies, siete colores de proyecto, tintas de contraste, tipografía, radios, espaciado, sombras, capas y transiciones. El índice de color del proyecto es estable entre vistas y temas. En el tema oscuro se utilizan las variantes profundas de la paleta, manteniendo el fondo neutro.

| Uso | Claro | Oscuro |
| --- | --- | --- |
| Fondo | `#F8F7F9` | `#111111` |
| Navegación | `#F5F5F7` | `#151515` |
| Panel | `#FFFFFF` | `#1B1B1E` |
| Borde | `#E5E5EA` | `#303035` |
| Texto principal | `#18181B` | `#F4F4F5` |
| Texto secundario | `#62626D` | `#A1A1AA` |
| Azul | `#C5D8F5` | `#263B61` |
| Lavanda | `#D8CFF5` | `#403052` |
| Rosa | `#F4D6ED` | `#482443` |
| Melocotón | `#F9DFBD` | `#573323` |
| Menta | `#BCEBDD` | `#35432D` |
| Celeste | `#BFE8F0` | `#254448` |
| Coral / rosa suave | `#F3C8C5` | `#E7B5DF` |

Geist es la familia principal, con Inter y fuentes del sistema como alternativas. Las cifras son tabulares. La jerarquía se sitúa entre 28 px para títulos principales, 18 px para secciones, 15 px para tarjetas, 14 px para texto y 11–12 px para metadatos. Los iconos son Lucide. Los radios son de 8 px en controles, 12 px en tarjetas, 14 px en paneles y 16 px en ventanas.

Los degradados se limitan a tarjetas, progresos, eventos, identidad y estados seleccionados. Las ventanas flotantes usan transparencias de alta opacidad y desenfoque para mantener el texto legible. Se respetan las preferencias de movimiento reducido. Los diálogos nativos controlan el foco y Escape; las opciones de los desplegables y los botones son navegables por teclado. El tablero dispone de selector de estado como alternativa accesible al arrastre.

La preferencia claro, oscuro o sistema se conserva localmente. La navegación contraída y los grupos cerrados se mantienen al cambiar de módulo. Cmd/Ctrl + K abre la búsqueda global de módulos, proyectos, tareas, hitos y recursos.

## Refinamiento de acceso y controles

Se conserva la identidad aprobada. El acceso utiliza un formulario sin contenedor exterior, isotipo y nombre centrados y un degradado ambiental superior que se desvanece hacia blanco o carbón. La cabecera lateral contiene marca y control de contracción; se retiran el descriptor y el bloque de oficina. Apariencia se centraliza en Configuración. El indicador de demostración se sitúa en Información del sistema.

Las superficies de los menús son neutras en ambos temas. Se ajustan los textos secundarios de tarjetas y el contraste localizado en Gantt, días del calendario y sobreasignaciones, sin cambiar la paleta corporativa. Las columnas numéricas se alinean a la derecha y las tablas mantienen desplazamiento horizontal cuando es necesario. Las pruebas axe-core complementan la revisión visual; no equivalen a una certificación WCAG completa.
