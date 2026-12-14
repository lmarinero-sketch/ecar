import ExcelJS from 'exceljs';

export interface EcarExcelColumn {
  header: string;
  key: string;
  width?: number;
  numFmt?: string;
  align?: 'left' | 'center' | 'right';
}

export interface EcarExcelSheetConfig {
  sheetName: string;
  title: string;
  subtitle?: string;
  /** Optional explicit columns. If omitted, inferred automatically from keys of `rows`. */
  columns?: EcarExcelColumn[];
  /** Array of plain objects (like XLSX.utils.json_to_sheet) */
  rows: Array<Record<string, any>>;
  /** Optional totals row values keyed by column key (or header if columns omitted) */
  totalsRow?: Record<string, any>;
}

export interface EcarExcelExportOptions extends EcarExcelSheetConfig {
  fileName: string;
}

export interface EcarMultiSheetExportOptions {
  fileName: string;
  sheets: EcarExcelSheetConfig[];
}

// ECAR Institutional Palette (Blue & Red)
const COLORS = {
  NAVY_DARK: 'FF0B2240',      // ECAR Primary Navy Banner
  BLUE_HEADER: 'FF133460',    // ECAR Table Header Blue
  RED_ACCENT: 'FFC81E1E',     // ECAR Signature Crimson Red
  WHITE: 'FFFFFFFF',
  ZEBRA_BG: 'FFF4F7FB',       // Soft clinical ice-blue zebra row
  TOTAL_BG: 'FFE8F0FA',       // Totals highlight row
  FOOTER_BG: 'FFF1F5F9',      // Footer strip background
  TEXT_DARK: 'FF0F172A',
  TEXT_MUTED: 'FF475569',
  SUBTITLE_TEXT: 'FFBFDBFE',  // Light sky blue on navy banner
  BORDER_LIGHT: 'FFDCE4EF',
  BORDER_HEADER: 'FF1E4477',
};

let cachedRomboBuffer: ArrayBuffer | null = null;
let romboLoadAttempted = false;

async function getRomboLogoBuffer(): Promise<ArrayBuffer | null> {
  if (romboLoadAttempted) return cachedRomboBuffer;
  romboLoadAttempted = true;
  try {
    const res = await fetch('/rombo.jpeg');
    if (!res.ok) return null;
    cachedRomboBuffer = await res.arrayBuffer();
    return cachedRomboBuffer;
  } catch {
    return null;
  }
}

function sanitizeSheetName(name: string, used: Set<string>): string {
  const cleaned = (name || 'Datos')
    .replace(/[\\/*?:[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31) || 'Datos';

  let finalName = cleaned;
  let counter = 2;
  while (used.has(finalName.toLowerCase())) {
    const suffix = ` (${counter})`;
    finalName = `${cleaned.slice(0, 31 - suffix.length)}${suffix}`;
    counter++;
  }
  used.add(finalName.toLowerCase());
  return finalName;
}

function getColumnLetter(colNumber: number): string {
  let temp = colNumber;
  let letter = '';
  while (temp > 0) {
    const rem = (temp - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

function isCurrencyHeader(header: string): boolean {
  return /(\$|monto|importe|total|precio|costo|subtotal|neto|iva|saldo|debe|haber|ars|valor|facturado|cobrado|pagado|presupuesto)/i.test(
    header
  );
}

function isCenteredHeader(header: string): boolean {
  return /^(n°|#|fecha|estado|legajo|cuil|dni|unidad|u\.m\.|tipo|prioridad|código|codigo|patente|hora|año|mes|activo)$/i.test(
    header.trim()
  );
}

function buildSheet(
  workbook: ExcelJS.Workbook,
  config: EcarExcelSheetConfig,
  logoId: number | null,
  usedSheetNames: Set<string>
) {
  const safeName = sanitizeSheetName(config.sheetName, usedSheetNames);
  const ws = workbook.addWorksheet(safeName, {
    properties: { defaultRowHeight: 21 },
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  // Infer columns if not explicitly provided
  const columns: EcarExcelColumn[] =
    config.columns && config.columns.length > 0
      ? config.columns
      : (() => {
          const keySet = new Set<string>();
          (config.rows || []).forEach(r => {
            Object.keys(r || {}).forEach(k => keySet.add(k));
          });
          if (keySet.size === 0) keySet.add('Detalle');
          return Array.from(keySet).map(k => ({ header: k, key: k }));
        })();

  const colCount = Math.max(columns.length, 4);
  const lastColLetter = getColumnLetter(colCount);

  // Set initial column keys/widths (we'll auto-size accurately after populating rows)
  ws.columns = columns.map(c => ({
    key: c.key,
    width: c.width || 16,
  }));

  // ==================== ROWS 1-3: CORPORATE ECAR NAVY BANNER ====================
  ws.getRow(1).height = 24;
  ws.getRow(2).height = 20;
  ws.getRow(3).height = 16;

  // Fill entire banner area (rows 1..3, cols 1..colCount) with ECAR Navy
  for (let r = 1; r <= 3; r++) {
    for (let c = 1; c <= colCount; c++) {
      const cell = ws.getCell(r, c);
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: COLORS.NAVY_DARK },
      };
    }
  }

  // Embed Rombo logo in top-left (col A, rows 1..3)
  if (logoId !== null) {
    ws.addImage(logoId, {
      tl: { col: 0.15, row: 0.18 },
      ext: { width: 54, height: 54 },
    });
  }

  // Title & Subtitle shifted to col B..lastCol so logo breathes cleanly in col A
  const titleStartCol = logoId !== null ? 2 : 1;
  const titleStartLetter = getColumnLetter(titleStartCol);

  ws.mergeCells(`${titleStartLetter}1:${lastColLetter}1`);
  const titleCell = ws.getCell(`${titleStartLetter}1`);
  titleCell.value = `ECAR ERP · ${config.title}`;
  titleCell.font = {
    name: 'Calibri',
    size: 14,
    bold: true,
    color: { argb: COLORS.WHITE },
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.mergeCells(`${titleStartLetter}2:${lastColLetter}2`);
  const subCell = ws.getCell(`${titleStartLetter}2`);
  const nowStr = new Date().toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  subCell.value = config.subtitle
    ? `${config.subtitle}  |  Generado: ${nowStr}`
    : `Documento Oficial ECAR  |  Generado: ${nowStr}  |  Registros: ${config.rows.length}`;
  subCell.font = {
    name: 'Calibri',
    size: 10,
    italic: true,
    color: { argb: COLORS.SUBTITLE_TEXT },
  };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.mergeCells(`${titleStartLetter}3:${lastColLetter}3`);
  const metaCell = ws.getCell(`${titleStartLetter}3`);
  metaCell.value = `Registros exportados: ${config.rows.length.toLocaleString('es-AR')}  ·  Listo para filtrar en Excel`;
  metaCell.font = {
    name: 'Calibri',
    size: 8.5,
    color: { argb: 'FF94A3B8' },
  };
  metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  // ==================== ROW 4: ECAR SIGNATURE RED ACCENT BAR ====================
  ws.getRow(4).height = 5;
  for (let c = 1; c <= colCount; c++) {
    ws.getCell(4, c).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: COLORS.RED_ACCENT },
    };
  }

  // ==================== ROW 5: CLEAN SPACER ====================
  ws.getRow(5).height = 8;

  // ==================== ROW 6: TABLE HEADER ROW ====================
  const HEADER_ROW_IDX = 6;
  const headerRow = ws.getRow(HEADER_ROW_IDX);
  headerRow.height = 26;

  columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header.toUpperCase();
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: COLORS.WHITE },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: COLORS.BLUE_HEADER },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: col.align || (isCurrencyHeader(col.header) ? 'right' : isCenteredHeader(col.header) ? 'center' : 'left'),
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: COLORS.BORDER_HEADER } },
      bottom: { style: 'medium', color: { argb: COLORS.RED_ACCENT } },
      left: { style: 'thin', color: { argb: COLORS.BORDER_HEADER } },
      right: { style: 'thin', color: { argb: COLORS.BORDER_HEADER } },
    };
  });

  // Track max text width per column for auto-sizing
  const maxLengths = columns.map(c => Math.max(c.header.length + 4, 11));
  if (logoId !== null && maxLengths.length > 0) {
    maxLengths[0] = Math.max(maxLengths[0], 14); // keep col A wide enough for Rombo logo
  }

  // ==================== DATA ROWS ====================
  const rows = config.rows || [];
  rows.forEach((rowObj, rIdx) => {
    const excelRowIdx = HEADER_ROW_IDX + 1 + rIdx;
    const excelRow = ws.getRow(excelRowIdx);
    excelRow.height = 20;
    const isZebra = rIdx % 2 === 1;

    columns.forEach((col, cIdx) => {
      const rawVal = rowObj ? rowObj[col.key] : '';
      const val = rawVal === null || rawVal === undefined ? '' : rawVal;
      const cell = excelRow.getCell(cIdx + 1);
      cell.value = val;

      const isNum = typeof val === 'number' && !isNaN(val);
      const isCurrency = isNum && (Boolean(col.numFmt?.includes('$')) || isCurrencyHeader(col.header));

      cell.font = {
        name: 'Calibri',
        size: 10,
        color: { argb: COLORS.TEXT_DARK },
      };

      if (isZebra) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: COLORS.ZEBRA_BG },
        };
      }

      if (col.numFmt) {
        cell.numFmt = col.numFmt;
      } else if (isCurrency) {
        cell.numFmt = '$ #,##0.00';
      } else if (isNum && !Number.isInteger(val)) {
        cell.numFmt = '#,##0.00';
      } else if (isNum) {
        cell.numFmt = '#,##0';
      }

      cell.alignment = {
        vertical: 'middle',
        horizontal:
          col.align ||
          (isNum ? 'right' : isCenteredHeader(col.header) ? 'center' : 'left'),
        wrapText: false,
      };

      cell.border = {
        top: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
        bottom: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
        left: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
        right: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
      };

      const strLen = String(val).length;
      if (strLen + 3 > maxLengths[cIdx]) {
        maxLengths[cIdx] = Math.min(strLen + 3, 46);
      }
    });
  });

  const lastDataRowIdx = HEADER_ROW_IDX + rows.length;

  // ==================== OPTIONAL TOTALS ROW ====================
  let currentEndRow = lastDataRowIdx;
  if (config.totalsRow) {
    currentEndRow = lastDataRowIdx + 1;
    const totRow = ws.getRow(currentEndRow);
    totRow.height = 24;
    columns.forEach((col, cIdx) => {
      const cell = totRow.getCell(cIdx + 1);
      const val = config.totalsRow?.[col.key] ?? '';
      cell.value = val;
      const isNum = typeof val === 'number' && !isNaN(val);
      cell.font = {
        name: 'Calibri',
        size: 10.5,
        bold: true,
        color: { argb: COLORS.NAVY_DARK },
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: COLORS.TOTAL_BG },
      };
      if (col.numFmt) {
        cell.numFmt = col.numFmt;
      } else if (isNum && isCurrencyHeader(col.header)) {
        cell.numFmt = '$ #,##0.00';
      } else if (isNum) {
        cell.numFmt = '#,##0.00';
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: col.align || (isNum ? 'right' : 'left'),
      };
      cell.border = {
        top: { style: 'medium', color: { argb: COLORS.NAVY_DARK } },
        bottom: { style: 'double', color: { argb: COLORS.NAVY_DARK } },
        left: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
        right: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
      };
    });
  }

  // ==================== AUTO-FILTER & FROZEN HEADER ====================
  const tableLastColLetter = getColumnLetter(columns.length);
  ws.autoFilter = {
    from: { row: HEADER_ROW_IDX, column: 1 },
    to: { row: Math.max(lastDataRowIdx, HEADER_ROW_IDX), column: columns.length },
  };
  ws.views = [{ state: 'frozen', ySplit: HEADER_ROW_IDX, showGridLines: true }];

  // Apply final smart column widths
  columns.forEach((col, idx) => {
    const wsCol = ws.getColumn(idx + 1);
    wsCol.width = col.width ? Math.max(col.width, 10) : Math.max(12, Math.min(maxLengths[idx], 46));
  });

  // ==================== FOOTER: "Realizado por Grow Labs" ====================
  const footerRowIdx = currentEndRow + 2;
  ws.mergeCells(`A${footerRowIdx}:${tableLastColLetter}${footerRowIdx}`);
  const footerRow = ws.getRow(footerRowIdx);
  footerRow.height = 24;

  const footerCell = ws.getCell(`A${footerRowIdx}`);
  footerCell.value = `Realizado por Grow Labs  ·  ECAR ERP  ·  Exportado el ${nowStr}`;
  footerCell.font = {
    name: 'Calibri',
    size: 9.5,
    bold: true,
    italic: true,
    color: { argb: COLORS.NAVY_DARK },
  };
  footerCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.FOOTER_BG },
  };
  footerCell.alignment = { vertical: 'middle', horizontal: 'center' };
  for (let c = 1; c <= columns.length; c++) {
    ws.getCell(footerRowIdx, c).border = {
      top: { style: 'medium', color: { argb: COLORS.RED_ACCENT } },
      bottom: { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } },
      left: c === 1 ? { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } } : undefined,
      right: c === columns.length ? { style: 'thin', color: { argb: COLORS.BORDER_LIGHT } } : undefined,
    };
  }
}

async function downloadWorkbook(workbook: ExcelJS.Workbook, fileName: string) {
  const safeFileName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Export a single-sheet corporate ECAR Excel workbook (with Rombo logo, ECAR blue/red styling,
 * Excel AutoFilter enabled, frozen header row, and "Realizado por Grow Labs" footer).
 */
export async function exportEcarExcel(options: EcarExcelExportOptions): Promise<void> {
  return exportEcarMultiSheetExcel({
    fileName: options.fileName,
    sheets: [
      {
        sheetName: options.sheetName,
        title: options.title,
        subtitle: options.subtitle,
        columns: options.columns,
        rows: options.rows,
        totalsRow: options.totalsRow,
      },
    ],
  });
}

/**
 * Export a multi-sheet corporate ECAR Excel workbook. Every sheet gets the Rombo logo,
 * ECAR blue/red banner, Excel AutoFilter, frozen header row, and "Realizado por Grow Labs" footer.
 */
export async function exportEcarMultiSheetExcel(
  options: EcarMultiSheetExportOptions
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ECAR ERP · Grow Labs';
  workbook.created = new Date();
  workbook.modified = new Date();

  const logoBuf = await getRomboLogoBuffer();
  const logoId =
    logoBuf !== null
      ? workbook.addImage({
          buffer: logoBuf,
          extension: 'jpeg',
        })
      : null;

  const usedSheetNames = new Set<string>();
  for (const sheet of options.sheets) {
    buildSheet(workbook, sheet, logoId, usedSheetNames);
  }

  await downloadWorkbook(workbook, options.fileName);
}
