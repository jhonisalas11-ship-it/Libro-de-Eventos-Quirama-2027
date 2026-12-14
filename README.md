# Libro Digital de Eventos 2027 – Comfenalco Antioquia | Recinto Quirama

Aplicación web interactiva para programar, controlar y consolidar las reservas de eventos del año **2027** (del 1 de enero al 31 de diciembre de 2027) en los 11 salones oficiales de **Recinto Quirama – Comfenalco Antioquia**.

## Características principales

- **Libro Diario (11 salones oficiales)**: Vista horizontal desplazable por día o semana, con encabezados por fecha en español, bloques independientes por salón, ficha estructurada de 3 columnas y franja de observaciones.
- **Validación estricta y control anti-overbooking**:
  - Bloqueo de guardado ante campos obligatorios faltantes (`CONTACTO`, `TEL`, `OFERTA N°`, `HERCULES TICKET` y `RESERVA ZEUS` son opcionales).
  - Validación inteligente de aforo máximo según salón y acomodación (`Tipo Teatro`, `Tipo Aula`, `Tipo U`, `Montaje Especial`) con sugerencias automáticas.
  - Selector de gestores oficiales (`Diego Franco` y `Nini Joha Diaz`).
  - Prevención de cruces por salón y fecha, con registro de trazabilidad (fecha, hora y operador).
- **Módulo de Resumen Semanal Condensado**:
  - Cuadrante matricial (`ESPACIOS` × `Días`) con total diario de PAX y vista alternativa de lista detallada.
  - Indicadores semanales (eventos confirmados, PAX acumulados, % ocupación de los 11 salones y consolidado A&B / alojamiento).
  - Exportación a **Excel (.xlsx)** nativo con estilos, **PDF** horizontal y copia en texto para WhatsApp o correo.
- **Persistencia local y sincronización con OneDrive**:
  - Guardado automático en `LocalStorage` y exportación/importación en formato JSON.
  - Conector integrado **OneDrive (File System Access API)** para vincular un archivo `.json` dentro de una carpeta compartida de OneDrive - Comfenalco Antioquia, con autoguardado al confirmar/editar/eliminar reservas y detección periódica de cambios (requiere abrir la página por `https://` desde GitHub Pages o `http://localhost`).

## Uso y sincronización con OneDrive (GitHub Pages)

1. Activar **GitHub Pages** en este repositorio (**Settings → Pages → Source: `main` / `/ (root)`**).
2. Abrir `https://jhonisalas11-ship-it.github.io/Libro-de-Eventos-Quirama-2027/` en **Microsoft Edge** o **Google Chrome**.
3. Hacer clic en **OneDrive: Sin conectar** en la barra superior:
   - El primer coordinador usa **Crear archivo nuevo en OneDrive** y lo guarda dentro de la carpeta compartida de OneDrive.
   - Los demás coordinadores usan **Vincular archivo existente de OneDrive** apuntando a ese mismo archivo `.json`.
