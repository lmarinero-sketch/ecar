import { exportEcarMultiSheetExcel, type EcarExcelSheetConfig } from './ecarExcelExport';

interface InvoiceRow {
  id: string;
  legal_entity_id?: string | null;
  issue_date: string | null;
  invoice_type: string | null;
  point_of_sale: string | null;
  invoice_number: string | null;
  net_amount_ars: number;
  iva_21_ars: number;
  iva_105_ars: number;
  iva_27_ars: number;
  exempt_ars: number;
  perceptions_iva_ars: number;
  perceptions_iibb_ars: number;
  total_ars: number;
  ocr_raw_data?: Record<string, unknown> | null;
  supplier?: { name: string; cuit?: string } | null;
}

/**
 * Generates and downloads a polished ECAR Excel file formatted as "Libro IVA Subdiario"
 * for Compras and Ventas, with Rombo logo, ECAR Blue/Red styling, AutoFilter, and Grow Labs footer.
 */
export function generateLibroIVA(
  invoices: InvoiceRow[],
  periodoDesde: string,
  periodoHasta: string,
  legalEntity?: { id: string; name: string; cuit: string | null }
) {
  const targetInvoices = legalEntity
    ? invoices.filter(i => i.legal_entity_id === legalEntity.id)
    : invoices;

  const compras = targetInvoices.filter(
    i => !i.ocr_raw_data?.tipo || i.ocr_raw_data?.tipo === 'compra'
  );
  const ventas = targetInvoices.filter(i => i.ocr_raw_data?.tipo === 'venta');

  const empresaName = legalEntity?.name
    ? legalEntity.name.toUpperCase()
    : 'ECAR ( REGALADO CARLOS ADOLFO )';

  const sheets: EcarExcelSheetConfig[] = [];

  // ── SHEET: COMPRAS ──
  if (compras.length > 0 || ventas.length === 0) {
    let totalCompra = 0;
    let totalNeto = 0;
    let totalIva = 0;
    let totalIibb = 0;

    const rows = compras.map(inv => {
      const name = (inv.ocr_raw_data?.proveedor_cliente as string) || inv.supplier?.name || '';
      const cuit = (inv.ocr_raw_data?.cuit as string) || inv.supplier?.cuit || '';
      const tipoFact = inv.invoice_type || (inv.ocr_raw_data?.tipo_factura as string) || '';
      const ptoVenta = inv.point_of_sale || (inv.ocr_raw_data?.punto_venta as string) || '';
      const nroFact = inv.invoice_number || (inv.ocr_raw_data?.numero_factura as string) || '';
      const total = Number(inv.total_ars) || 0;
      const neto = Number(inv.net_amount_ars) || 0;
      const iva =
        (Number(inv.iva_21_ars) || 0) +
        (Number(inv.iva_105_ars) || 0) +
        (Number(inv.iva_27_ars) || 0);
      const iibb = Number(inv.perceptions_iibb_ars) || 0;

      totalCompra += total;
      totalNeto += neto;
      totalIva += iva;
      totalIibb += iibb;

      return {
        fecha: inv.issue_date || '',
        tipo: tipoFact,
        pto_venta: ptoVenta,
        nro_compr: nroFact,
        proveedor: name,
        cuit,
        total_compra: total,
        neto,
        iva,
        fact_bc: tipoFact === 'B' || tipoFact === 'C' ? total : '',
        iibb: iibb || '',
      };
    });

    sheets.push({
      sheetName: 'COMPRAS',
      title: `Subdiario IVA Compras — ${empresaName}`,
      subtitle: `Período informado: ${periodoDesde} al ${periodoHasta}`,
      columns: [
        { header: 'Fecha', key: 'fecha', width: 13, align: 'center' },
        { header: 'Tipo', key: 'tipo', width: 8, align: 'center' },
        { header: 'P. Venta', key: 'pto_venta', width: 10, align: 'center' },
        { header: 'Nro. Compr.', key: 'nro_compr', width: 14, align: 'center' },
        { header: 'Proveedor / Denominación', key: 'proveedor', width: 38 },
        { header: 'CUIT', key: 'cuit', width: 16, align: 'center' },
        { header: 'Importe Total ($)', key: 'total_compra', width: 18, numFmt: '$ #,##0.00' },
        { header: 'Imp. Neto Gravado ($)', key: 'neto', width: 18, numFmt: '$ #,##0.00' },
        { header: 'IVA Liquidado ($)', key: 'iva', width: 16, numFmt: '$ #,##0.00' },
        { header: 'Fact. B y C ($)', key: 'fact_bc', width: 15, numFmt: '$ #,##0.00' },
        { header: 'IIBB / LH ($)', key: 'iibb', width: 14, numFmt: '$ #,##0.00' },
      ],
      rows,
      totalsRow: {
        proveedor: 'TOTALES',
        total_compra: totalCompra,
        neto: totalNeto,
        iva: totalIva,
        iibb: totalIibb,
      },
    });
  }

  // ── SHEET: VENTAS ──
  if (ventas.length > 0) {
    let totalVenta = 0;
    let totalNeto = 0;
    let totalIva = 0;
    let totalIibb = 0;

    const rows = ventas.map(inv => {
      const name = (inv.ocr_raw_data?.proveedor_cliente as string) || '';
      const cuit = (inv.ocr_raw_data?.cuit as string) || '';
      const tipoFact = inv.invoice_type || (inv.ocr_raw_data?.tipo_factura as string) || '';
      const ptoVenta = inv.point_of_sale || (inv.ocr_raw_data?.punto_venta as string) || '';
      const nroFact = inv.invoice_number || (inv.ocr_raw_data?.numero_factura as string) || '';
      const total = Number(inv.total_ars) || 0;
      const neto = Number(inv.net_amount_ars) || 0;
      const iva =
        (Number(inv.iva_21_ars) || 0) +
        (Number(inv.iva_105_ars) || 0) +
        (Number(inv.iva_27_ars) || 0);
      const iibb = Number(inv.perceptions_iibb_ars) || 0;

      totalVenta += total;
      totalNeto += neto;
      totalIva += iva;
      totalIibb += iibb;

      return {
        fecha: inv.issue_date || '',
        tipo: tipoFact,
        pto_venta: ptoVenta,
        nro_compr: nroFact,
        cliente: name,
        cuit,
        total_venta: total,
        neto,
        iva,
        fact_bc: tipoFact === 'B' || tipoFact === 'C' ? total : '',
        iibb: iibb || '',
      };
    });

    sheets.push({
      sheetName: 'VENTAS',
      title: `Subdiario IVA Ventas — ${empresaName}`,
      subtitle: `Período informado: ${periodoDesde} al ${periodoHasta}`,
      columns: [
        { header: 'Fecha', key: 'fecha', width: 13, align: 'center' },
        { header: 'Tipo', key: 'tipo', width: 8, align: 'center' },
        { header: 'P. Venta', key: 'pto_venta', width: 10, align: 'center' },
        { header: 'Nro. Compr.', key: 'nro_compr', width: 14, align: 'center' },
        { header: 'Cliente / Denominación', key: 'cliente', width: 38 },
        { header: 'CUIT', key: 'cuit', width: 16, align: 'center' },
        { header: 'Importe Total ($)', key: 'total_venta', width: 18, numFmt: '$ #,##0.00' },
        { header: 'Imp. Neto Gravado ($)', key: 'neto', width: 18, numFmt: '$ #,##0.00' },
        { header: 'IVA Liquidado ($)', key: 'iva', width: 16, numFmt: '$ #,##0.00' },
        { header: 'Fact. B y C ($)', key: 'fact_bc', width: 15, numFmt: '$ #,##0.00' },
        { header: 'IIBB / LH ($)', key: 'iibb', width: 14, numFmt: '$ #,##0.00' },
      ],
      rows,
      totalsRow: {
        cliente: 'TOTALES',
        total_venta: totalVenta,
        neto: totalNeto,
        iva: totalIva,
        iibb: totalIibb,
      },
    });
  }

  const fileName = `Libro_IVA_${legalEntity?.name?.replace(/[^a-zA-Z0-9]/g, '_') || 'General'}_${periodoDesde.replace(/-/g, '')}_${periodoHasta.replace(/-/g, '')}.xlsx`;
  void exportEcarMultiSheetExcel({ fileName, sheets });
}
