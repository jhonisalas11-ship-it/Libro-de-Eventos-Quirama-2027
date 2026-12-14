# Guía de Uso – Libro Digital de Eventos 2027 en Excel (y Power BI)

## 1. Archivo principal listo para usar (`Libro_Digital_Eventos_2027_Quirama.xlsx`)

El archivo `Libro_Digital_Eventos_2027_Quirama.xlsx` es una **réplica exacta de la aplicación web** y funciona **sin macros** en Excel de escritorio, OneDrive y Excel Web:

- **`Libro_Diario`**: Réplica visual y funcional del Libro Diario (encabezados verdes `#D9EAD3`, bloques durazno `#F9D5C4` por salón, ficha de 3 columnas con los 23 campos + `ESTADO`, franja amarilla `#FFF200` de `OBSERVACIONES` y trazabilidad).
  - Cambie los recuadros amarillos de la fila 4 (`Fecha (2027)`, `Vista: Semana/Día`, `Salón`, `Tipo Evento`, `Estado`, `Buscar`) para navegar y filtrar todo el año 2027.
  - La fila 3 muestra el conteo en vivo de reservas por mes (`Ene 2027` a `Dic 2027`).
  - La fila 6–7 muestra los 6 indicadores KPI del período.
- **`Resumen_Semanal`**: Réplica exacta del Módulo de Resumen Semanal Condensado.
  - Selector de las 53 semanas de 2027 (`Semana 1` a `Semana 53`) y filtros (`Salón`, `Gestor`, `Tipo`).
  - 4 tarjetas KPI + Consolidado Semanal A&B y Alojamiento (7 servicios).
  - **Cuadrante Matriz (`ESPACIOS` × `Días`)** en tonos lavanda/morado (`#B4A7D6` / `#D9D2E9`) con PAX en rojo y línea de servicios (`DES/RAM/ALM/RPM/CENA/CAFÉ/ALOJ`), más fila `TOTAL PAX`.
  - **Lista Detallada Semanal** debajo de la matriz (filas 40–64).
- **`Base_Reservas` (`tblReservas`)**: Tabla estructurada donde se registran/editan reservas con listas desplegables oficiales, validación automática de aforos por salón/acomodación, detección de cruces anti-overbooking y verificación de campos obligatorios (columnas `AD–AR`, resaltadas en verde `OK`/`VÁLIDA` o rojo `REVISAR`).
- **`Config_Salones` (`tblSalones`)**: Catálogo oficial de los 11 salones de Recinto Quirama y sus aforos (`Tipo Teatro`, `Tipo Aula`, `Tipo U`, `Montaje Especial`).
- **`Catalogos`**: Calendario completo de las 53 semanas de 2027, listas oficiales y operador activo (`B2`).

---

## 2. Conexión directa a Power BI (Opcional)

Las tablas estructuradas **`tblReservas`** (`Base_Reservas`), **`tblSalones`** (`Config_Salones`) y el calendario de semanas en **`Catalogos`** están normalizadas para conectarse directamente desde **Power BI Desktop**:
1. En Power BI Desktop: **Obtener datos → Libro de Excel → `Libro_Digital_Eventos_2027_Quirama.xlsx`**.
2. Seleccione `tblReservas` y `tblSalones` y relacione por `SALON` ↔ `NOMBRE`.

---

## 3. Activar versión con Macros y Formulario Modal (`.xlsm`)

En este equipo, Excel tiene bloqueado el acceso programático al proyecto VBA por seguridad del Centro de Confianza. Puede activar el formulario emergente (`frmReserva`), botones de navegación, exportación PDF/WhatsApp y respaldo JSON compatible con la web de dos formas:

### Opción A – Importar los módulos manualmente (30 segundos)
1. Abra `Libro_Digital_Eventos_2027_Quirama.xlsx` en Excel de escritorio.
2. Presione `Alt + F11` para abrir el Editor de VBA.
3. En el menú **Archivo → Importar archivo...**, importe:
   - `vba/modQuiramaLibro.bas`
   - `vba/frmReserva.frm`
4. En el código de las hojas `Libro_Diario`, `Resumen_Semanal` y `Base_Reservas` (opcional para abrir al hacer doble clic en cualquier salón o fila), pegue:
   ```vba
   Private Sub Worksheet_BeforeDoubleClick(ByVal Target As Range, Cancel As Boolean)
       Cancel = True
       modQuiramaLibro.AbrirFormularioDesdeCelda Me, Target
   End Sub
   ```
5. Guarde como **Libro de Excel habilitado para macros (`Libro_Digital_Eventos_2027_Quirama.xlsm`)**.

### Opción B – Compilación automática
1. En Excel: **Archivo → Opciones → Centro de confianza → Configuración del Centro de confianza → Configuración de macros**.
2. Marque **"Confiar en el acceso al modelo de objetos de proyectos de VBA"** y acepte.
3. Avíseme y generaré automáticamente el archivo `.xlsm` con los formularios, eventos de doble clic y botones vinculados.
