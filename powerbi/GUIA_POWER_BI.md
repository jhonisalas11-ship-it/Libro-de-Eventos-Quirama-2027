# Kit Power BI – Libro Digital de Eventos 2027 (Recinto Quirama)

> **Importante:** Power BI Desktop no está instalado en este equipo, por lo que no se puede compilar un archivo binario `.pbix` directamente desde aquí. Además, Power BI es una herramienta de visualización/analítica de **solo lectura**: el registro y edición de reservas con validaciones continúa realizándose en [Libro_Digital_Eventos_2027_Quirama.xlsx](file:///c:/Users/jsalasb/OneDrive%20-%20Comfenalco%20Antioquia/COMFENALCO%202026/Libro%20de%20Evento%202027/Libro_Digital_Eventos_2027_Quirama.xlsx) (o en la aplicación web), y Power BI se actualiza con un clic en **Actualizar**.

## Pasos para armar el `.pbix` en Power BI Desktop (5 minutos)

1. **Cargar datos con Power Query (`Script_PowerQuery_M.pq`)**:
   - En Power BI Desktop, vaya a **Inicio → Transformar datos**.
   - Cree 3 **Consultas en blanco** (`Salones`, `Reservas`, `Calendario_2027`) y pegue cada bloque del archivo [Script_PowerQuery_M.pq](file:///c:/Users/jsalasb/OneDrive%20-%20Comfenalco%20Antioquia/COMFENALCO%202026/Libro%20de%20Evento%202027/powerbi/Script_PowerQuery_M.pq) en el **Editor avanzado**.
   - Presione **Cerrar y aplicar**.

2. **Relaciones del modelo**:
   - `Calendario_2027[Fecha]` (`1`) ──▶ `Reservas[FECHA]` (`*`)
   - `Salones[NOMBRE]` (`1`) ──▶ `Reservas[SALON]` (`*`)

3. **Aplicar tema visual oficial de Comfenalco / Quirama**:
   - En **Ver → Temas → Examinar temas**, seleccione [Tema_Quirama_Comfenalco_2027.json](file:///c:/Users/jsalasb/OneDrive%20-%20Comfenalco%20Antioquia/COMFENALCO%202026/Libro%20de%20Evento%202027/powerbi/Tema_Quirama_Comfenalco_2027.json).

4. **Crear las medidas DAX**:
   - Cree una tabla o carpeta de medidas y copie las fórmulas de [Medidas_DAX_Quirama_2027.dax](file:///c:/Users/jsalasb/OneDrive%20-%20Comfenalco%20Antioquia/COMFENALCO%202026/Libro%20de%20Evento%202027/powerbi/Medidas_DAX_Quirama_2027.dax).

5. **Organizar las páginas réplica de la web**:
   - **Página 1 – Libro Diario (11 Salones)**:
     - Segmentadores: `Calendario_2027[Mes]`, `Calendario_2027[SemanaLabel]`, `Salones[NOMBRE]`, `Reservas[TIPO_EVENTO]`, `Reservas[GESTOR]`.
     - Tarjetas KPI: `Dias Visibles`, `Eventos Confirmados`, `Bloques Disponibles`, `Total PAX`, `Ocupacion %`.
     - Objeto visual **Tabla** con todos los 23 campos de `Reservas` + formato condicional verde (`CONFIRMADA`) y amarillo en `OBSERVACIONES`.
   - **Página 2 – Resumen Semanal Condensado**:
     - Segmentadores: `Calendario_2027[SemanaLabel]`, `Salones[NOMBRE]`, `Reservas[GESTOR]`, `Reservas[TIPO_EVENTO]`.
     - Tarjetas KPI + tarjetas A&B (`Desayunos PAX`, `Almuerzos PAX`, `Alojamiento Eventos`, etc.).
     - Objeto visual **Matriz**:
       - **Filas**: `Salones[NOMBRE]` (ordenado por `Salones[ORDEN]`)
       - **Columnas**: `Calendario_2027[FechaLarga]` (ordenado por `Calendario_2027[Fecha]`)
       - **Valores**: `[Celda Matriz Semanal]` (el tema JSON aplica automáticamente los encabezados lavanda `#B4A7D6` y totales `#D9D2E9`).
     - Debajo, **Tabla** con la Lista Detallada Semanal.
   - Guarde el archivo como `Libro_Eventos_2027_Quirama.pbix`.
