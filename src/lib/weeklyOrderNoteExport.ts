import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { WeeklyOrderNote } from './types';
import { exportEcarExcel } from './ecarExcelExport';

const STATUS_LABELS: Record<string, string> = {
  borrador: 'Borrador',
  por_revisar: 'Por revisar',
  en_revision: 'En revisión',
  aprobada: 'Aprobada',
  parcial: 'Aprobada parcial',
  devuelta: 'Devuelta',
};

const DECISION_LABELS: Record<string, string> = {
  pendiente: 'Pendiente',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

const ITEM_TYPE_LABELS: Record<string, string> = {
  insumo: 'Insumo',
  material: 'Material',
  herramienta: 'Herramienta',
  servicio: 'Servicio',
};

function fmtARS(v: number): string {
  return `$ ${Math.round(v || 0).toLocaleString('es-AR')}`;
}

function fmtDate(iso?: string | null): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const p = clean.split('-');
  if (p.length !== 3) return iso;
  return `${p[2]}/${p[1]}/${p[0]}`;
}

async function loadLogoBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Exporta una Nota de Pedido Semanal a Excel corporativo ECAR
 * (Logo Rombo, colores azul/rojo ECAR, AutoFilter y pie "Realizado por Grow Labs").
 */
export async function exportWeeklyOrderNoteExcel(note: WeeklyOrderNote): Promise<void> {
  const items = note.items || [];
  let totalSolicitado = 0;
  let totalAprobado = 0;

  const rows = items.map((it, idx) => {
    const reqQty = Number(it.requested_qty) || 0;
    const reqPrice = Number(it.requested_unit_price) || 0;
    const reqSub = reqQty * reqPrice;
    const appQty = it.decision === 'rechazado' ? 0 : Number(it.approved_qty ?? reqQty) || 0;
    const appPrice = it.decision === 'rechazado' ? 0 : Number(it.approved_unit_price ?? reqPrice) || 0;
    const appSub = it.decision === 'rechazado' ? 0 : appQty * appPrice;

    totalSolicitado += reqSub;
    if (it.decision === 'aprobado') totalAprobado += appSub;

    return {
      n: it.line_number || idx + 1,
      item: it.measure ? `${it.description} (${it.measure})` : it.description,
      tipo: ITEM_TYPE_LABELS[it.item_type] || it.item_type,
      prioridad: (it.priority || 'normal').toUpperCase(),
      motivo: it.reason || '—',
      cant_sol: reqQty,
      unidad: it.unit || 'u',
      precio_sol: reqPrice,
      sub_sol: reqSub,
      cant_aprob: it.decision === 'rechazado' ? 0 : appQty,
      precio_aprob: it.decision === 'rechazado' ? 0 : appPrice,
      sub_aprob: appSub,
      estado:
        it.decision === 'aprobado' && it.has_changes
          ? 'Aprobado c/ cambios'
          : DECISION_LABELS[it.decision] || it.decision,
      oc_proveedor: it.purchase_order_number
        ? `${it.purchase_order_number}${it.assigned_supplier_name ? ` · ${it.assigned_supplier_name}` : ''}`
        : it.assigned_supplier_name || '—',
      obs_logistica: it.logistics_notes || '—',
      obs_compras: it.purchase_notes || '—',
    };
  });

  await exportEcarExcel({
    fileName: `Nota_Pedido_${note.code}_${new Date().toISOString().slice(0, 10)}.xlsx`,
    sheetName: note.code,
    title: `Nota de Pedido ${note.code} — ${note.sector_label}`,
    subtitle: `Solicitante: ${note.requester_name || '—'} · Destino: ${note.destination || 'Pañol Central'} · Estado: ${STATUS_LABELS[note.status] || note.status}`,
    columns: [
      { header: 'N°', key: 'n', width: 7, align: 'center' },
      { header: 'Material / Insumo / Herramienta', key: 'item', width: 34 },
      { header: 'Tipo', key: 'tipo', width: 13, align: 'center' },
      { header: 'Prioridad', key: 'prioridad', width: 11, align: 'center' },
      { header: 'Motivo', key: 'motivo', width: 18 },
      { header: 'Cant. Sol.', key: 'cant_sol', width: 11, align: 'right' },
      { header: 'Unidad', key: 'unidad', width: 9, align: 'center' },
      { header: 'Precio Sol. ($)', key: 'precio_sol', width: 15, numFmt: '$ #,##0.00' },
      { header: 'Subtotal Sol. ($)', key: 'sub_sol', width: 16, numFmt: '$ #,##0.00' },
      { header: 'Cant. Aprob.', key: 'cant_aprob', width: 12, align: 'right' },
      { header: 'Precio Aprob. ($)', key: 'precio_aprob', width: 16, numFmt: '$ #,##0.00' },
      { header: 'Subtotal Aprob. ($)', key: 'sub_aprob', width: 17, numFmt: '$ #,##0.00' },
      { header: 'Estado', key: 'estado', width: 18, align: 'center' },
      { header: 'OC / Proveedor', key: 'oc_proveedor', width: 26 },
      { header: 'Obs. Logística', key: 'obs_logistica', width: 22 },
      { header: 'Obs. Compras', key: 'obs_compras', width: 26 },
    ],
    rows,
    totalsRow: {
      item: 'TOTALES',
      sub_sol: totalSolicitado,
      sub_aprob: totalAprobado,
    },
  });
}

/**
 * Exporta una Nota de Pedido Semanal a PDF institucional ECAR listo para imprimir (A4 Horizontal).
 */
export async function exportWeeklyOrderNotePdf(note: WeeklyOrderNote): Promise<void> {
  const doc = new jsPDF('l', 'pt', 'a4');
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  // Header Navy Bar
  doc.setFillColor(11, 34, 64); // #0B2240
  doc.rect(0, 0, pageW, 66, 'F');

  // ECAR Crimson Red Accent Bar
  doc.setFillColor(200, 30, 30); // #C81E1E
  doc.rect(0, 66, pageW, 4, 'F');

  // Logo Rombo (fallback logoECAR)
  const logoData = (await loadLogoBase64('/rombo.jpeg')) || (await loadLogoBase64('/logoECAR.png'));
  if (logoData) {
    try {
      const fmt = logoData.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(logoData, fmt, 32, 10, 46, 46);
    } catch {
      // ignore logo error
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('NOTA DE PEDIDO SEMANAL', 92, 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(191, 219, 254);
  doc.text(`ECAR ERP · Gerencia de Logística y Compras · ${note.sector_label || ''}`, 92, 47);

  // Code badge top right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(note.code, pageW - 36, 30, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(226, 232, 240);
  doc.text(`Estado: ${(STATUS_LABELS[note.status] || note.status).toUpperCase()}`, pageW - 36, 47, {
    align: 'right',
  });

  // Metadata box
  const boxY = 82;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(32, boxY, pageW - 64, 50, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(11, 34, 64);
  doc.text(`OBRA / SECTOR: ${note.sector_label || '—'}`, 44, boxY + 18);
  doc.text(`SOLICITANTE: ${note.requester_name || '—'}`, 320, boxY + 18);
  doc.text(`FECHA PEDIDO: ${fmtDate(note.order_date)}`, 590, boxY + 18);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`Destino: ${note.destination || 'Pañol Central'}`, 44, boxY + 35);
  doc.text(
    `Semana: ${note.week_from ? `${fmtDate(note.week_from)} al ${fmtDate(note.week_to)}` : '—'}`,
    320,
    boxY + 35
  );
  doc.text(`Revisado por: ${note.reviewed_by || 'Pendiente'}`, 590, boxY + 35);

  // Table
  const items = note.items || [];
  let totalReq = 0;
  let totalApp = 0;

  const body = items.map((it, idx) => {
    const reqQty = Number(it.requested_qty) || 0;
    const reqPrice = Number(it.requested_unit_price) || 0;
    const reqSub = reqQty * reqPrice;
    const appQty = it.decision === 'rechazado' ? 0 : Number(it.approved_qty ?? reqQty) || 0;
    const appPrice = it.decision === 'rechazado' ? 0 : Number(it.approved_unit_price ?? reqPrice) || 0;
    const appSub = it.decision === 'rechazado' ? 0 : appQty * appPrice;
    totalReq += reqSub;
    if (it.decision === 'aprobado') totalApp += appSub;

    const statusText =
      it.decision === 'aprobado' && it.has_changes
        ? 'Aprobado (aj.)'
        : DECISION_LABELS[it.decision] || it.decision;

    return [
      String(it.line_number || idx + 1),
      it.measure ? `${it.description} (${it.measure})` : it.description,
      ITEM_TYPE_LABELS[it.item_type] || it.item_type,
      (it.priority || 'normal').toUpperCase(),
      `${reqQty} ${it.unit} × ${fmtARS(reqPrice)}`,
      it.decision === 'rechazado' ? '—' : `${appQty} ${it.unit} × ${fmtARS(appPrice)}`,
      it.decision === 'rechazado' ? '$ 0' : fmtARS(appSub),
      statusText,
      it.purchase_order_number
        ? `${it.purchase_order_number}${it.assigned_supplier_name ? `\n${it.assigned_supplier_name}` : ''}`
        : it.assigned_supplier_name || '—',
      it.purchase_notes || it.logistics_notes || '—',
    ];
  });

  autoTable(doc, {
    startY: boxY + 62,
    head: [
      [
        'N°',
        'Ítem / Medida',
        'Tipo',
        'Prior.',
        'Solicitado',
        'Aprobado',
        'Subtotal',
        'Estado',
        'OC / Proveedor',
        'Observación',
      ],
    ],
    body,
    theme: 'grid',
    headStyles: {
      fillColor: [19, 52, 96],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 7.8,
      textColor: [15, 23, 42],
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [244, 247, 251],
    },
    columnStyles: {
      0: { cellWidth: 24, halign: 'center' },
      1: { cellWidth: 160, fontStyle: 'bold' },
      2: { cellWidth: 52, halign: 'center' },
      3: { cellWidth: 44, halign: 'center' },
      4: { cellWidth: 85, halign: 'right' },
      5: { cellWidth: 85, halign: 'right' },
      6: { cellWidth: 66, halign: 'right', fontStyle: 'bold' },
      7: { cellWidth: 62, halign: 'center' },
      8: { cellWidth: 86 },
      9: { cellWidth: 114 },
    },
    didParseCell: data => {
      if (data.section === 'body' && data.column.index === 7) {
        const val = String(data.cell.raw || '');
        if (val.startsWith('Aprobado')) {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Rechazado') {
          data.cell.styles.textColor = [200, 30, 30];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: 32, right: 32 },
  });

  const finalY = ((doc as any).lastAutoTable?.finalY || 260) + 18;

  // Totals strip
  doc.setFillColor(232, 240, 250);
  doc.roundedRect(pageW - 310, finalY, 278, 34, 5, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Total Solicitado: ${fmtARS(totalReq)}`, pageW - 298, finalY + 14);
  doc.setFontSize(10.5);
  doc.setTextColor(11, 34, 64);
  doc.text(`Total Aprobado: ${fmtARS(totalApp)}`, pageW - 298, finalY + 28);

  // Signatures
  const signY = Math.min(Math.max(finalY + 68, pageH - 72), pageH - 58);
  doc.setDrawColor(148, 163, 184);
  doc.line(90, signY, 270, signY);
  doc.line(pageW - 270, signY, pageW - 90, signY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text('Solicitante / Ger. Logística', 180, signY + 12, { align: 'center' });
  doc.text('Revisión / Ger. Compras', pageW - 180, signY + 12, { align: 'center' });

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(200, 30, 30);
    doc.setLineWidth(1);
    doc.line(32, pageH - 26, pageW - 32, pageH - 26);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(11, 34, 64);
    doc.text(
      `Realizado por Grow Labs · ECAR ERP · Emitido el ${new Date().toLocaleString('es-AR')}`,
      32,
      pageH - 14
    );
    doc.text(`Página ${p} de ${totalPages}`, pageW - 32, pageH - 14, { align: 'right' });
  }

  doc.save(`ECAR_Nota_Pedido_${note.code}.pdf`);
}
