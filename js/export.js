/**
 * Exportación del Libro Diario y del Resumen Semanal Condensado a:
 *  1. Excel (.xlsx) nativo con formato OOXML estilizado (colores, bordes y estructura original).
 *  2. PDF mediante vista de impresión de alta fidelidad (1 hoja horizontal para Resumen Semanal).
 *  3. Texto formateado con viñetas para compartir por correo o WhatsApp.
 */
(function (global) {
  'use strict';

  const {
    BOOK_COLUMNS,
    MONTHS_ES,
    parseISODate,
    formatFullDateSpanish,
    formatShortDateSpanish,
    formatTimestampSpanish,
    formatSalonCapacitiesSummary
  } = global.QuiramaData;

  /* =========================================================================
   * 1. UTILIDADES ZIP (PKZIP STORE) & XML PARA XLSX NATIVO
   * ========================================================================= */
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function createZipBlob(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const now = new Date();
    const dosTime =
      ((now.getHours() & 0x1f) << 11) |
      ((now.getMinutes() & 0x3f) << 5) |
      ((now.getSeconds() >> 1) & 0x1f);
    const dosDate =
      (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
      (((now.getMonth() + 1) & 0x0f) << 5) |
      (now.getDate() & 0x1f);

    for (const file of files) {
      const nameBytes = encoder.encode(file.name);
      const dataBytes = typeof file.content === 'string'
        ? encoder.encode(file.content)
        : file.content;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }

    let centralSize = 0;
    for (const part of centralParts) centralSize += part.length;

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(
      [...localParts, ...centralParts, eocd],
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
    );
  }

  function escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function colNumberToName(colIndex1Based) {
    let n = colIndex1Based;
    let name = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      name = String.fromCharCode(65 + rem) + name;
      n = Math.floor((n - 1) / 26);
    }
    return name;
  }

  function buildStylesXml() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="11">
    <font><sz val="10"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF0F3D2E"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF5C2617"/><name val="Calibri"/></font>
    <font><b/><sz val="9"/><color rgb="FF1B4332"/><name val="Calibri"/></font>
    <font><b/><sz val="9"/><color rgb="FF000000"/><name val="Calibri"/></font>
    <font><i/><sz val="9"/><color rgb="FF475569"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF006847"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="9"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFDC2626"/><name val="Calibri"/></font>
    <font><sz val="8"/><color rgb="FF334155"/><name val="Calibri"/></font>
  </fonts>
  <fills count="10">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9EAD3"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF9D5C4"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE2EFDA"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF200"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFB4A7D6"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9D2E9"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FF94A3B8"/></left>
      <right style="thin"><color rgb="FF94A3B8"/></right>
      <top style="thin"><color rgb="FF94A3B8"/></top>
      <bottom style="thin"><color rgb="FF94A3B8"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="medium"><color rgb="FF475569"/></left>
      <right style="medium"><color rgb="FF475569"/></right>
      <top style="medium"><color rgb="FF475569"/></top>
      <bottom style="medium"><color rgb="FF475569"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="15">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="top" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="7" fillId="8" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="7" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="8" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="9" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="right" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="10" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="7" fillId="9" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="right" vertical="center"/>
    </xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;
  }

  function packageSingleSheetXlsx({ sheetName, colWidths, rowsMap, rowHeights, merges }) {
    const colsXml = colWidths
      .map((cw) => `<col min="${cw.col}" max="${cw.col}" width="${cw.width}" customWidth="1"/>`)
      .join('');

    const sortedRowNums = Array.from(rowsMap.keys()).sort((a, b) => a - b);
    const sheetRowsXml = sortedRowNums
      .map((rNum) => {
        const colsMap = rowsMap.get(rNum);
        const sortedCols = Array.from(colsMap.keys()).sort((a, b) => a - b);
        const cellsXml = sortedCols
          .map((cNum) => {
            const cell = colsMap.get(cNum);
            const ref = `${colNumberToName(cNum)}${rNum}`;
            return `<c r="${ref}" s="${cell.styleId}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
          })
          .join('');
        const ht = rowHeights.get(rNum);
        const htAttrs = ht ? ` ht="${ht}" customHeight="1"` : '';
        return `<row r="${rNum}"${htAttrs}>${cellsXml}</row>`;
      })
      .join('');

    const mergesXml = merges.length
      ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
      : '';

    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="18"/>
  <cols>${colsXml}</cols>
  <sheetData>${sheetRowsXml}</sheetData>
  ${mergesXml}
  <pageSetup orientation="landscape" paperSize="1"/>
</worksheet>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXml(sheetName.slice(0, 31))}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    return createZipBlob([
      { name: '[Content_Types].xml', content: contentTypesXml },
      { name: '_rels/.rels', content: rootRelsXml },
      { name: 'xl/workbook.xml', content: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
      { name: 'xl/styles.xml', content: buildStylesXml() },
      { name: 'xl/worksheets/sheet1.xml', content: sheetXml }
    ]);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* =========================================================================
   * 2. EXPORTAR LIBRO DIARIO A EXCEL (.XLSX) Y PDF
   * ========================================================================= */
  function exportBookToXlsx({ dates, salons, reservationsMap, scopeLabel, filterSummary }) {
    const rowsMap = new Map();
    const rowHeights = new Map();
    const merges = [];

    function setCell(r, c, value, styleId) {
      if (!rowsMap.has(r)) rowsMap.set(r, new Map());
      rowsMap.get(r).set(c, { value: value == null ? '' : String(value), styleId });
    }

    function mergeAndFill(r1, c1, r2, c2, value, styleId) {
      merges.push(`${colNumberToName(c1)}${r1}:${colNumberToName(c2)}${r2}`);
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          setCell(r, c, r === r1 && c === c1 ? value : '', styleId);
        }
      }
    }

    mergeAndFill(1, 1, 1, 12, `LIBRO DIGITAL DE EVENTOS 2027 – COMFENALCO ANTIOQUIA | RECINTO QUIRAMA (${scopeLabel})`, 8);
    rowHeights.set(1, 24);
    mergeAndFill(2, 1, 2, 12, `Exportado el ${formatTimestampSpanish(new Date().toISOString())} | ${filterSummary}`, 7);
    rowHeights.set(2, 18);

    const startRow = 4;
    const colWidths = [];
    const maxGridRows = Math.max(
      BOOK_COLUMNS[0].fields.length,
      BOOK_COLUMNS[1].fields.length,
      BOOK_COLUMNS[2].fields.length
    ); // 8 filas

    dates.forEach((dateStr, dayIdx) => {
      const baseCol = dayIdx * 7 + 1;
      colWidths.push(
        { col: baseCol, width: 17 },
        { col: baseCol + 1, width: 24 },
        { col: baseCol + 2, width: 20 },
        { col: baseCol + 3, width: 22 },
        { col: baseCol + 4, width: 19 },
        { col: baseCol + 5, width: 11 },
        { col: baseCol + 6, width: 3 }
      );

      let cursorRow = startRow;
      mergeAndFill(cursorRow, baseCol, cursorRow, baseCol + 5, formatFullDateSpanish(dateStr), 1);
      rowHeights.set(cursorRow, 24);
      cursorRow += 1;

      salons.forEach((salon) => {
        const res = reservationsMap.get(`${dateStr}__${salon.id}`) || null;
        const statusLabel = res ? 'CONFIRMADA' : 'DISPONIBLE';
        const capInfo = formatSalonCapacitiesSummary(salon);

        mergeAndFill(
          cursorRow,
          baseCol,
          cursorRow,
          baseCol + 5,
          `${salon.name} (${capInfo}) — ${statusLabel}`,
          2
        );
        rowHeights.set(cursorRow, 21);
        cursorRow += 1;

        for (let rIdx = 0; rIdx < maxGridRows; rIdx++) {
          const f1 = BOOK_COLUMNS[0].fields[rIdx] || null;
          const f2 = BOOK_COLUMNS[1].fields[rIdx] || null;
          const f3 = BOOK_COLUMNS[2].fields[rIdx] || null;

          setCell(cursorRow, baseCol, f1 ? f1.label : (rIdx === 7 ? 'ESTADO' : ''), 3);
          setCell(cursorRow, baseCol + 1, f1 ? (res ? res[f1.key] : '') : (res ? 'CONFIRMADA' : 'DISPONIBLE'), 4);

          setCell(cursorRow, baseCol + 2, f2 ? f2.label : '', 3);
          setCell(cursorRow, baseCol + 3, f2 && res ? res[f2.key] : '', 4);

          setCell(cursorRow, baseCol + 4, f3 ? f3.label : '', 3);
          setCell(cursorRow, baseCol + 5, f3 && res ? res[f3.key] : '', 4);

          rowHeights.set(cursorRow, 19);
          cursorRow += 1;
        }

        mergeAndFill(cursorRow, baseCol, cursorRow, baseCol + 5, 'OBSERVACIONES', 5);
        rowHeights.set(cursorRow, 18);
        cursorRow += 1;

        const obsText = res
          ? `${res.observaciones}\n[Guardado por: ${res.savedBy} | Última mod.: ${formatTimestampSpanish(res.updatedAt)}]`
          : 'Salón disponible para reserva.';
        mergeAndFill(cursorRow, baseCol, cursorRow, baseCol + 5, obsText, 6);
        rowHeights.set(cursorRow, 46);
        cursorRow += 2;
      });
    });

    const blob = packageSingleSheetXlsx({
      sheetName: 'Libro Quirama 2027',
      colWidths,
      rowsMap,
      rowHeights,
      merges
    });

    const safeScope = scopeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    global.QuiramaExport.downloadBlob(blob, `Libro-Eventos-2027-Quirama-${safeScope}.xlsx`);
    return blob;
  }

  function exportBookToPdf({ dates, salons, reservationsMap, scopeLabel, filterSummary }) {
    const printRoot = document.getElementById('printSection');
    if (!printRoot) return;

    const maxGridRows = Math.max(
      BOOK_COLUMNS[0].fields.length,
      BOOK_COLUMNS[1].fields.length,
      BOOK_COLUMNS[2].fields.length
    );

    const daysHtml = dates.map((dateStr) => {
      const blocksHtml = salons.map((salon) => {
        const res = reservationsMap.get(`${dateStr}__${salon.id}`) || null;
        const rowsHtml = Array.from({ length: maxGridRows }, (_, idx) => {
          const f1 = BOOK_COLUMNS[0].fields[idx] || null;
          const f2 = BOOK_COLUMNS[1].fields[idx] || null;
          const f3 = BOOK_COLUMNS[2].fields[idx] || null;
          return `
            <tr>
              <td class="p-lbl">${escapeHtml(f1 ? f1.label : (idx === 7 ? 'ESTADO' : ''))}</td>
              <td class="p-val">${escapeHtml(f1 ? (res ? res[f1.key] : '') : (res ? 'CONFIRMADA' : 'DISPONIBLE'))}</td>
              <td class="p-lbl">${escapeHtml(f2 ? f2.label : '')}</td>
              <td class="p-val">${escapeHtml(f2 && res ? res[f2.key] : '')}</td>
              <td class="p-lbl">${escapeHtml(f3 ? f3.label : '')}</td>
              <td class="p-val p-val-yn">${escapeHtml(f3 && res ? res[f3.key] : '')}</td>
            </tr>
          `;
        }).join('');

        const obsText = res
          ? escapeHtml(res.observaciones)
          : '<span class="p-empty-note">Salón disponible — sin reserva registrada.</span>';
        const trace = res
          ? `<div class="p-trace">Guardado por: ${escapeHtml(res.savedBy)} · Actualizado: ${escapeHtml(formatTimestampSpanish(res.updatedAt))}</div>`
          : '';

        return `
          <div class="p-salon-block">
            <div class="p-salon-hdr">
              <span>${escapeHtml(salon.name)} (${escapeHtml(formatSalonCapacitiesSummary(salon))})</span>
              <span class="p-status ${res ? 'is-reserved' : 'is-available'}">${res ? 'CONFIRMADA' : 'DISPONIBLE'}</span>
            </div>
            <table class="p-book-table">
              <tbody>${rowsHtml}</tbody>
            </table>
            <div class="p-obs-banner">OBSERVACIONES</div>
            <div class="p-obs-body">${obsText}${trace}</div>
          </div>
        `;
      }).join('');

      return `
        <section class="p-day-section">
          <div class="p-day-hdr">${escapeHtml(formatFullDateSpanish(dateStr))}</div>
          ${blocksHtml}
        </section>
      `;
    }).join('');

    printRoot.innerHTML = `
      <div class="p-doc-header">
        <div>
          <h1>Libro Digital de Eventos 2027 – Comfenalco Antioquia | Recinto Quirama</h1>
          <p><strong>Alcance:</strong> ${escapeHtml(scopeLabel)} · <strong>Filtros:</strong> ${escapeHtml(filterSummary)}</p>
        </div>
        <div class="p-doc-meta">Generado: ${escapeHtml(formatTimestampSpanish(new Date().toISOString()))}</div>
      </div>
      ${daysHtml}
    `;

    requestAnimationFrame(() => {
      global.print();
    });
  }

  /* =========================================================================
   * 3. EXPORTADORES DEL RESUMEN SEMANAL CONDENSADO (XLSX, PDF 1 HOJA Y TEXTO)
   * ========================================================================= */
  function getCompactServicesList(res) {
    const tags = [];
    if (res.desayuno === 'SÍ') tags.push('DES');
    if (res.refrigerioAm === 'SÍ') tags.push('REF AM');
    if (res.almuerzo === 'SÍ') tags.push('ALM');
    if (res.refrigerioPm === 'SÍ') tags.push('REF PM');
    if (res.cena === 'SÍ') tags.push('CENA');
    if (res.estacionCafe === 'SÍ') tags.push('CAFÉ');
    if (res.alojamiento === 'SÍ') tags.push('ALOJ');
    if (res.videoBeamSonido === 'SÍ') tags.push('VB/SON');
    return tags;
  }

  function formatWeekBannerTitle(weekInfo) {
    const d1 = parseISODate(weekInfo.start);
    const d2 = parseISODate(weekInfo.end);
    const day1 = d1.getDate();
    const day2 = d2.getDate();
    const m1 = MONTHS_ES[d1.getMonth()].toUpperCase();
    const m2 = MONTHS_ES[d2.getMonth()].toUpperCase();
    if (d1.getMonth() === d2.getMonth()) {
      return `SEMANA DEL ${day1} AL ${day2} DE ${m1} DE 2027`;
    }
    return `SEMANA DEL ${day1} DE ${m1} AL ${day2} DE ${m2} DE 2027`;
  }

  function getMatrixServiceLine(ev) {
    const parts = [];
    if (ev.desayuno === 'SÍ') parts.push('DES');
    if (ev.refrigerioAm === 'SÍ') parts.push('RAM');
    if (ev.almuerzo === 'SÍ') parts.push('ALM');
    if (ev.refrigerioPm === 'SÍ') parts.push('RPM');
    if (ev.cena === 'SÍ') parts.push('CENA');
    if (ev.estacionCafe === 'SÍ') parts.push('CAFÉ');
    if (ev.alojamiento === 'SÍ') parts.push('ALOJ');
    if (parts.length > 0) {
      return parts.join('/');
    }
    return ev.observaciones && ev.observaciones !== 'SIN OBSERVACIONES'
      ? ev.observaciones.slice(0, 46).toUpperCase()
      : ev.acomodacion.toUpperCase();
  }

  function exportWeeklySummaryToXlsx({ weekInfo, salons, events, kpis, filterSummary }) {
    const rowsMap = new Map();
    const rowHeights = new Map();
    const merges = [];

    function setCell(r, c, value, styleId) {
      if (!rowsMap.has(r)) rowsMap.set(r, new Map());
      rowsMap.get(r).set(c, { value: value == null ? '' : String(value), styleId });
    }

    function mergeAndFill(r1, c1, r2, c2, value, styleId) {
      merges.push(`${colNumberToName(c1)}${r1}:${colNumberToName(c2)}${r2}`);
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          setCell(r, c, r === r1 && c === c1 ? value : '', styleId);
        }
      }
    }

    const activeSalons = salons
      .filter((s) => s.active !== false)
      .sort((a, b) => (a.order || 999) - (b.order || 999));

    const eventsMap = new Map();
    const dayPaxTotals = new Map();
    weekInfo.dates.forEach((d) => dayPaxTotals.set(d, 0));
    events.forEach((ev) => {
      eventsMap.set(`${ev.date}__${ev.salonId}`, ev);
      dayPaxTotals.set(ev.date, (dayPaxTotals.get(ev.date) || 0) + (Number(ev.cantidadPax) || 0));
    });

    const totalCols = 1 + weekInfo.dates.length * 2;
    const colWidths = [{ col: 1, width: 22 }];
    weekInfo.dates.forEach((_, idx) => {
      const cLeft = 2 + idx * 2;
      colWidths.push({ col: cLeft, width: 24 }, { col: cLeft + 1, width: 6 });
    });

    // Fila 1: Banner morado/lavanda SEMANA DEL ...
    setCell(1, 1, '', 9);
    mergeAndFill(1, 2, 1, totalCols, formatWeekBannerTitle(weekInfo), 9);
    rowHeights.set(1, 24);

    // Fila 2: ESPACIOS + Fechas completas en español
    setCell(2, 1, 'ESPACIOS', 10);
    weekInfo.dates.forEach((d, idx) => {
      const cLeft = 2 + idx * 2;
      mergeAndFill(2, cLeft, 2, cLeft + 1, formatFullDateSpanish(d), 9);
    });
    rowHeights.set(2, 22);

    // Filas de los 11 salones (2 filas por salón: arriba Empresa + PAX rojo, abajo servicios)
    let rCursor = 3;
    activeSalons.forEach((salon) => {
      mergeAndFill(rCursor, 1, rCursor + 1, 1, salon.name, 10);
      weekInfo.dates.forEach((d, idx) => {
        const cLeft = 2 + idx * 2;
        const ev = eventsMap.get(`${d}__${salon.id}`);
        if (ev) {
          setCell(rCursor, cLeft, String(ev.empresa || '').toUpperCase(), 11);
          setCell(rCursor, cLeft + 1, String(ev.cantidadPax || ''), 12);
          mergeAndFill(rCursor + 1, cLeft, rCursor + 1, cLeft + 1, getMatrixServiceLine(ev), 13);
        } else {
          setCell(rCursor, cLeft, '', 11);
          setCell(rCursor, cLeft + 1, '', 12);
          mergeAndFill(rCursor + 1, cLeft, rCursor + 1, cLeft + 1, '', 13);
        }
      });
      rowHeights.set(rCursor, 18);
      rowHeights.set(rCursor + 1, 16);
      rCursor += 2;
    });

    // Fila final: TOTAL PAX
    setCell(rCursor, 1, 'TOTAL PAX', 10);
    weekInfo.dates.forEach((d, idx) => {
      const cLeft = 2 + idx * 2;
      mergeAndFill(rCursor, cLeft, rCursor, cLeft + 1, String(dayPaxTotals.get(d) || 0), 14);
    });
    rowHeights.set(rCursor, 22);

    // Pie de consolidado A&B y filtros debajo de la matriz
    const footerRow = rCursor + 2;
    const abText = `CONSOLIDADO SEMANAL — Eventos: ${kpis.totalEvents} | Total PAX: ${kpis.totalPax} | Desayunos: ${kpis.services.desayuno.pax} pax | Ref AM: ${kpis.services.refrigerioAm.pax} pax | Almuerzos: ${kpis.services.almuerzo.pax} pax | Ref PM: ${kpis.services.refrigerioPm.pax} pax | Cenas: ${kpis.services.cena.pax} pax | Café: ${kpis.services.estacionCafe.pax} pax | Aloj: ${kpis.services.alojamiento.events} ev. | Filtros: ${filterSummary}`;
    mergeAndFill(footerRow, 1, footerRow, totalCols, abText, 7);
    rowHeights.set(footerRow, 20);

    const blob = packageSingleSheetXlsx({
      sheetName: `Resumen Sem ${weekInfo.weekNumber}`,
      colWidths,
      rowsMap,
      rowHeights,
      merges
    });

    global.QuiramaExport.downloadBlob(blob, `Resumen-Semanal-S${weekInfo.weekNumber}-Quirama-2027.xlsx`);
    return blob;
  }

  function exportWeeklySummaryToPdf({ weekInfo, salons, events, kpis, filterSummary }) {
    const printRoot = document.getElementById('printSection');
    if (!printRoot) return;

    const activeSalons = salons
      .filter((s) => s.active !== false)
      .sort((a, b) => (a.order || 999) - (b.order || 999));

    const eventsMap = new Map();
    const dayPaxTotals = new Map();
    weekInfo.dates.forEach((d) => dayPaxTotals.set(d, 0));
    events.forEach((ev) => {
      eventsMap.set(`${ev.date}__${ev.salonId}`, ev);
      dayPaxTotals.set(ev.date, (dayPaxTotals.get(ev.date) || 0) + (Number(ev.cantidadPax) || 0));
    });

    const headerDaysHtml = weekInfo.dates
      .map((d) => `<th>${escapeHtml(formatFullDateSpanish(d))}</th>`)
      .join('');

    const bodyRowsHtml = activeSalons.map((salon) => {
      const cellsHtml = weekInfo.dates.map((d) => {
        const ev = eventsMap.get(`${d}__${salon.id}`);
        if (!ev) return `<td class="p-mtx-empty"></td>`;
        return `
          <td class="p-mtx-cell">
            <div class="p-mtx-top">
              <span class="p-mtx-emp">${escapeHtml(String(ev.empresa || '').toUpperCase())}</span>
              <span class="p-mtx-pax">${ev.cantidadPax}</span>
            </div>
            <div class="p-mtx-srv">${escapeHtml(getMatrixServiceLine(ev))}</div>
          </td>
        `;
      }).join('');
      return `
        <tr>
          <th class="p-mtx-space">${escapeHtml(salon.name)}</th>
          ${cellsHtml}
        </tr>
      `;
    }).join('');

    const totalsHtml = weekInfo.dates
      .map((d) => `<td class="p-mtx-total-val">${dayPaxTotals.get(d) || 0}</td>`)
      .join('');

    printRoot.innerHTML = `
      <div class="p-weekly-sheet">
        <div class="p-doc-header" style="margin-bottom:6px;">
          <div>
            <h1>${escapeHtml(formatWeekBannerTitle(weekInfo))} — Recinto Quirama</h1>
            <p>Comfenalco Antioquia · <strong>Eventos:</strong> ${kpis.totalEvents} · <strong>Total PAX:</strong> ${kpis.totalPax.toLocaleString('es-CO')} · <strong>Ocupación:</strong> ${kpis.occupancyPct}% · <strong>Filtros:</strong> ${escapeHtml(filterSummary)}</p>
          </div>
          <div class="p-doc-meta">Generado: ${escapeHtml(formatTimestampSpanish(new Date().toISOString()))}</div>
        </div>

        <table class="p-mtx-table">
          <thead>
            <tr>
              <th class="p-mtx-corner"></th>
              <th colspan="${weekInfo.dates.length}" class="p-mtx-banner">${escapeHtml(formatWeekBannerTitle(weekInfo))}</th>
            </tr>
            <tr>
              <th class="p-mtx-space-hdr">ESPACIOS</th>
              ${headerDaysHtml}
            </tr>
          </thead>
          <tbody>
            ${bodyRowsHtml}
          </tbody>
          <tfoot>
            <tr>
              <th class="p-mtx-total-lbl">TOTAL PAX</th>
              ${totalsHtml}
            </tr>
          </tfoot>
        </table>

        <div class="p-wk-ab-foot">
          <strong>Consolidado A&amp;B y Alojamiento:</strong>
          Desayunos: ${kpis.services.desayuno.events} ev (${kpis.services.desayuno.pax} pax) ·
          Ref. AM: ${kpis.services.refrigerioAm.events} ev (${kpis.services.refrigerioAm.pax} pax) ·
          Almuerzos: ${kpis.services.almuerzo.events} ev (${kpis.services.almuerzo.pax} pax) ·
          Ref. PM: ${kpis.services.refrigerioPm.events} ev (${kpis.services.refrigerioPm.pax} pax) ·
          Cenas: ${kpis.services.cena.events} ev (${kpis.services.cena.pax} pax) ·
          Café: ${kpis.services.estacionCafe.events} ev (${kpis.services.estacionCafe.pax} pax) ·
          Alojamiento: ${kpis.services.alojamiento.events} ev (${kpis.services.alojamiento.pax} pax)
        </div>
      </div>
    `;

    requestAnimationFrame(() => {
      global.print();
    });
  }

  function buildWeeklySummaryText({ weekInfo, salons, events, kpis }) {
    const lines = [];
    lines.push(`*RESUMEN SEMANAL DE EVENTOS CONFIRMADOS – RECINTO QUIRAMA 2027*`);
    lines.push(`*${weekInfo.label}*`);
    lines.push(`────────────────────────────────────────`);
    lines.push(`• *Eventos confirmados:* ${kpis.totalEvents}`);
    lines.push(`• *Total PAX semana:* ${kpis.totalPax.toLocaleString('es-CO')} asistentes`);
    lines.push(`• *Ocupación (11 salones):* ${kpis.occupancyPct}%`);
    lines.push(`• *Consolidado A&B y Alojamiento:*`);
    lines.push(`  - Desayunos: ${kpis.services.desayuno.events} ev. (${kpis.services.desayuno.pax} pax)`);
    lines.push(`  - Refrigerios AM: ${kpis.services.refrigerioAm.events} ev. (${kpis.services.refrigerioAm.pax} pax)`);
    lines.push(`  - Almuerzos: ${kpis.services.almuerzo.events} ev. (${kpis.services.almuerzo.pax} pax)`);
    lines.push(`  - Refrigerios PM: ${kpis.services.refrigerioPm.events} ev. (${kpis.services.refrigerioPm.pax} pax)`);
    lines.push(`  - Cenas: ${kpis.services.cena.events} ev. (${kpis.services.cena.pax} pax)`);
    lines.push(`  - Estación de Café: ${kpis.services.estacionCafe.events} ev. (${kpis.services.estacionCafe.pax} pax)`);
    lines.push(`  - Alojamiento: ${kpis.services.alojamiento.events} ev. (${kpis.services.alojamiento.pax} pax)`);
    lines.push(``);

    if (events.length === 0) {
      lines.push(`_Sin eventos confirmados para los filtros actuales en esta semana._`);
    } else {
      lines.push(`*PROGRAMACIÓN DETALLADA:*`);
      let lastDate = '';
      events.forEach((ev) => {
        if (ev.date !== lastDate) {
          lastDate = ev.date;
          lines.push(``);
          lines.push(`📅 *${formatFullDateSpanish(ev.date).toUpperCase()}*`);
        }
        const salon = salons.find((s) => s.id === ev.salonId);
        const srv = getCompactServicesList(ev).join(', ') || 'Sin servicios A&B';
        lines.push(`• *${salon ? salon.name : ev.salonId}* | ${ev.empresa} (${ev.cantidadPax} PAX · ${ev.acomodacion} · ${ev.tipoEvento})`);
        lines.push(`  Servicios: ${srv} | Hércules: ${ev.herculesTicket} / Zeus: ${ev.reservaZeus} | Gestor: ${ev.gestor}`);
        lines.push(`  Obs: ${ev.observaciones}`);
      });
    }

    return lines.join('\n');
  }

  global.QuiramaExport = {
    exportBookToXlsx,
    exportBookToPdf,
    exportWeeklySummaryToXlsx,
    exportWeeklySummaryToPdf,
    buildWeeklySummaryText,
    getCompactServicesList,
    getMatrixServiceLine,
    formatWeekBannerTitle,
    downloadBlob
  };
})(window);
