import { useModalStore } from '../store/useModalStore';
import {
  buildEscPosTicketBytes,
  printViaFormNavigation,
  printViaWebSerial,
  tryPrintViaLocalBridge,
  uint8ToBase64,
} from './escpos58mm';

/**
 * Generador unificado de Tickets Térmicos de 58 mm (ESC/POS nativo + Modal en la misma app).
 * - Intenta primero impresión directa ESC/POS vía fetch simple (text/plain) al puente local 127.0.0.1:18181.
 * - Si el navegador/PWA bloquea subrecursos a localhost (Chrome Local Network Access) o el puente aún
 *   no se inició, muestra un modal dentro del mismo origen HTTPS (nunca about:blank) con:
 *   1) Envío directo al Puente PowerShell con fallback automático por navegación (<form POST text/plain>)
 *      que esquiva el bloqueo Local Network Access de Chrome/Edge PWA y funciona incluso con el .ps1 v1.
 *   2) Impresión directa USB / Serial (Web Serial API en contexto seguro HTTPS).
 *   3) Descarga del script ecar-print-bridge.ps1.
 *   4) Impresión estándar por driver de Windows.
 */

export interface ThermalTicketField {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface ThermalTicketItem {
  code?: string;
  quantity: number;
  unit?: string;
  description: string;
}

export interface ThermalTicket58mmOptions {
  documentTitle: string;
  subtitle?: string;
  badgeLabel: string;
  badgeCode: string;
  fields: ThermalTicketField[];
  itemsTitle?: string;
  items?: ThermalTicketItem[];
  notes?: string;
  authorizationTitle?: string;
  authorizationText?: string;
  signatureImage?: string | null;
  signatureLineLabel?: string;
  qrPayload: string;
  footerCode?: string;
}

const escapeHtml = (str: string): string =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function buildTicketInnerMarkup(opts: ThermalTicket58mmOptions, qrUrl: string): string {
  const fieldsHtml = opts.fields
    .filter(f => f.value !== undefined && f.value !== null && String(f.value).trim() !== '')
    .map(
      f => `
      <div class="ecar-t58-row ${f.highlight ? 'ecar-t58-bold' : ''}">
        <span>${escapeHtml(f.label)} ${escapeHtml(f.value)}</span>
      </div>`
    )
    .join('');

  const hasItems = Array.isArray(opts.items);
  const itemsHtml = hasItems
    ? (opts.items || [])
        .map(
          it => `
        <div class="ecar-t58-row ecar-t58-bold">
          ${escapeHtml(String(it.quantity))}${it.unit ? ` ${escapeHtml(it.unit)}` : ''} x ${escapeHtml(it.description)}
        </div>
        ${it.code ? `<div class="ecar-t58-row">  Cod: ${escapeHtml(it.code)}</div>` : ''}`
        )
        .join('')
    : '';

  return `
    <div class="ecar-t58-bold">${escapeHtml(opts.documentTitle)}</div>
    <div class="ecar-t58-bold">ECAR S.A.S</div>
    ${opts.subtitle ? `<div class="ecar-t58-bold">${escapeHtml(opts.subtitle)}</div>` : ''}
    <div class="ecar-t58-divider"></div>
    <div class="ecar-t58-bold">${escapeHtml(opts.badgeLabel.toUpperCase())}: ${escapeHtml(opts.badgeCode)}</div>
    ${fieldsHtml}
    ${
      hasItems
        ? `<div class="ecar-t58-divider"></div>
           <div class="ecar-t58-bold">${escapeHtml(opts.itemsTitle || `DETALLE (${opts.items?.length || 0})`)}</div>
           ${itemsHtml || '<div class="ecar-t58-row">Sin ítems</div>'}`
        : ''
    }
    ${opts.notes ? `<div class="ecar-t58-divider"></div><div class="ecar-t58-row">Obs.: ${escapeHtml(opts.notes)}</div>` : ''}
    ${
      opts.authorizationTitle || opts.authorizationText || opts.signatureImage
        ? `<div style="margin-top:6px;">
             ${opts.authorizationTitle ? `<div class="ecar-t58-bold">${escapeHtml(opts.authorizationTitle.toUpperCase())}</div>` : ''}
             ${opts.authorizationText ? `<div class="ecar-t58-row">${escapeHtml(opts.authorizationText)}</div>` : ''}
             ${opts.signatureImage ? `<img class="ecar-t58-sig-img" src="${opts.signatureImage}" alt="Firma" />` : ''}
           </div>`
        : ''
    }
    ${
      opts.signatureLineLabel
        ? `<div class="ecar-t58-sign-line"></div><div>${escapeHtml(opts.signatureLineLabel)}</div>`
        : ''
    }
    <div class="ecar-t58-qr-box">
      <img src="${qrUrl}" alt="QR" />
    </div>
    <div class="ecar-t58-bold" style="margin-top:4px;">${escapeHtml(opts.footerCode || opts.badgeCode)}</div>
    <div>Documento valido - Sistema ECAR ERP</div>
  `;
}

function printViaBrowserDriver(opts: ThermalTicket58mmOptions, ticketInnerMarkup: string) {
  const win = window.open('', '_blank', 'width=400,height=700');
  if (!win) return;
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(opts.documentTitle)} — ${escapeHtml(opts.badgeCode)}</title>
  <style>
    @page { size: 58mm auto; margin: 0mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; color: #000 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { background: #fff !important; width: 58mm; margin: 0; padding: 0; }
    .ecar-t58-ticket { width: 44mm; max-width: 44mm; margin: 0; padding: 1mm 0 2mm 0; font-family: 'Courier New', Courier, monospace; font-size: 8.5pt; line-height: 1.25; word-break: break-word; }
    .ecar-t58-bold { font-weight: 700; }
    .ecar-t58-divider { border-top: 1px dashed #000; margin: 4px 0; }
    .ecar-t58-row { margin: 1.5px 0; }
    .ecar-t58-sig-img { display: block; max-width: 32mm; max-height: 12mm; margin: 4px auto 2px; object-fit: contain; }
    .ecar-t58-sign-line { border-bottom: 1px dashed #000; height: 14px; margin-top: 8px; margin-bottom: 2px; }
    .ecar-t58-qr-box { margin-top: 6px; text-align: center; }
    .ecar-t58-qr-box img { width: 26mm; height: 26mm; display: inline-block; }
  </style>
</head>
<body>
  <div class="ecar-t58-ticket">${ticketInnerMarkup}</div>
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 250); };
  </script>
</body>
</html>`;
  win.document.write(html);
  win.document.close();
}

export async function printThermalTicket58mm(opts: ThermalTicket58mmOptions) {
  const escposBytes = await buildEscPosTicketBytes(opts);
  const escposBase64 = uint8ToBase64(escposBytes);

  // 1. Intentar impresión directa ESC/POS RAW vía puente local Windows en la ventana principal HTTPS
  const printedViaBridge = await tryPrintViaLocalBridge(escposBytes, 5000);
  if (printedViaBridge) {
    useModalStore
      .getState()
      .showAlert('Ticket Impreso (ESC/POS 58mm)', `El comprobante ${opts.badgeCode} se envió directamente a la impresora térmica.`);
    return;
  }

  // 2. Renderizar Modal en el mismo documento HTTPS (evita about:blank donde Chrome/PWA bloquea Red Local y Web Serial)
  if (typeof document === 'undefined') return;

  const existing = document.getElementById('ecar-thermal-ticket-modal');
  if (existing) existing.remove();

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const bridgeDownloadUrl = `${origin}/ecar-print-bridge.ps1`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&data=${encodeURIComponent(
    opts.qrPayload
  )}`;
  const ticketInnerMarkup = buildTicketInnerMarkup(opts, qrUrl);

  const overlay = document.createElement('div');
  overlay.id = 'ecar-thermal-ticket-modal';
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.55);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:16px;';

  overlay.innerHTML = `
    <style>
      #ecar-thermal-ticket-card {
        background:#ffffff;
        color:#0f172a;
        width:100%;
        max-width:400px;
        max-height:92vh;
        border-radius:14px;
        border:1px solid #cbd5e1;
        box-shadow:0 24px 48px rgba(15,23,42,0.28);
        display:flex;
        flex-direction:column;
        overflow:hidden;
        font-family:'Inter','Segoe UI',Arial,sans-serif;
      }
      .ecar-t58-hdr {
        display:flex;
        align-items:center;
        justify-content:space-between;
        padding:12px 16px;
        background:#f8fafc;
        border-bottom:1px solid #e2e8f0;
      }
      .ecar-t58-hdr h4 {
        margin:0;
        font-size:14px;
        font-weight:700;
        color:#0f172a;
      }
      .ecar-t58-close {
        background:transparent;
        border:none;
        font-size:18px;
        line-height:1;
        color:#64748b;
        cursor:pointer;
        padding:4px 8px;
        border-radius:6px;
      }
      .ecar-t58-close:hover { background:#e2e8f0; color:#0f172a; }
      .ecar-t58-body {
        padding:14px 16px;
        overflow-y:auto;
        display:flex;
        flex-direction:column;
        gap:12px;
      }
      .ecar-t58-controls {
        background:#f8fafc;
        border:1px solid #e2e8f0;
        border-radius:10px;
        padding:12px;
        display:flex;
        flex-direction:column;
        gap:7px;
      }
      .ecar-t58-controls p {
        margin:0 0 2px;
        font-size:11.5px;
        line-height:1.4;
        color:#475569;
      }
      .ecar-t58-btn {
        width:100%;
        padding:9px 12px;
        font-size:12px;
        font-weight:700;
        border:1px solid #cbd5e1;
        border-radius:8px;
        background:#ffffff;
        color:#0f172a;
        cursor:pointer;
        text-decoration:none;
        text-align:center;
        display:block;
        transition:background 0.15s;
      }
      .ecar-t58-btn:hover { background:#f1f5f9; }
      .ecar-t58-btn-primary {
        background:#0B2240;
        border-color:#0B2240;
        color:#ffffff;
      }
      .ecar-t58-btn-primary:hover { background:#16355f; }
      .ecar-t58-btn-accent {
        background:#0284c7;
        border-color:#0284c7;
        color:#ffffff;
      }
      .ecar-t58-btn-accent:hover { background:#0369a1; }
      .ecar-t58-status {
        font-size:11.5px;
        font-weight:600;
        text-align:center;
        min-height:16px;
        color:#0f172a;
        margin-top:2px;
      }
      .ecar-t58-preview-wrap {
        background:#ffffff;
        border:1px dashed #cbd5e1;
        border-radius:10px;
        padding:12px;
      }
      .ecar-t58-ticket {
        width:45mm;
        max-width:45mm;
        margin:0 auto;
        color:#000000;
        font-family:'Courier New',Courier,monospace;
        font-size:8.5pt;
        line-height:1.25;
        word-break:break-word;
      }
      .ecar-t58-bold { font-weight:700; }
      .ecar-t58-divider { border-top:1px dashed #000; margin:4px 0; }
      .ecar-t58-row { margin:1.5px 0; }
      .ecar-t58-sig-img { display:block; max-width:32mm; max-height:12mm; margin:4px auto 2px; object-fit:contain; }
      .ecar-t58-sign-line { border-bottom:1px dashed #000; height:14px; margin-top:8px; margin-bottom:2px; }
      .ecar-t58-qr-box { margin-top:6px; text-align:center; }
      .ecar-t58-qr-box img { width:26mm; height:26mm; display:inline-block; }
    </style>

    <div id="ecar-thermal-ticket-card">
      <div class="ecar-t58-hdr">
        <h4>Impresión Térmica ESC/POS (58mm)</h4>
        <button type="button" class="ecar-t58-close" id="ecar-t58-close-btn" title="Cerrar">✕</button>
      </div>
      <div class="ecar-t58-body">
        <div class="ecar-t58-controls">
          <p>Con <b>ecar-print-bridge.ps1</b> abierto en PowerShell (o por cable USB/COM), presioná para imprimir en formato ESC/POS nativo:</p>
          <button type="button" class="ecar-t58-btn ecar-t58-btn-primary" id="ecar-t58-bridge-btn">
            Imprimir con Puente PowerShell (POS58)
          </button>
          <button type="button" class="ecar-t58-btn ecar-t58-btn-accent" id="ecar-t58-serial-btn">
            Imprimir Directo USB / COM (Sin Puente)
          </button>
          <a class="ecar-t58-btn" href="${bridgeDownloadUrl}" download="ecar-print-bridge.ps1">
            Descargar Puente Windows (.ps1)
          </a>
          <button type="button" class="ecar-t58-btn" id="ecar-t58-driver-btn">
            Imprimir por Navegador (Driver Windows)
          </button>
          <div class="ecar-t58-status" id="ecar-t58-status"></div>
        </div>

        <div class="ecar-t58-preview-wrap">
          <div class="ecar-t58-ticket">${ticketInnerMarkup}</div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeModal = () => overlay.remove();
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal();
  });
  overlay.querySelector('#ecar-t58-close-btn')?.addEventListener('click', closeModal);

  const statusEl = overlay.querySelector('#ecar-t58-status') as HTMLElement | null;

  overlay.querySelector('#ecar-t58-bridge-btn')?.addEventListener('click', async () => {
    if (statusEl) statusEl.textContent = 'Enviando ticket al puente local 127.0.0.1:18181...';
    const okFetch = await tryPrintViaLocalBridge(escposBytes, 1200);
    if (okFetch) {
      if (statusEl) statusEl.textContent = 'Ticket ESC/POS enviado a la impresora.';
      setTimeout(closeModal, 700);
      return;
    }

    // Si Chrome/PWA bloqueó fetch() a 127.0.0.1 (Local Network Access), usar POST por navegación top-level
    // (< 1.2s mantiene activo el gesto de usuario para abrir y cerrar automáticamente la ventana auxiliar)
    const dispatched = printViaFormNavigation(escposBase64);
    if (dispatched) {
      if (statusEl) {
        statusEl.textContent =
          'Orden enviada al puente local (127.0.0.1:18181). Verificá la consola PowerShell.';
      }
      setTimeout(closeModal, 1200);
    } else if (statusEl) {
      statusEl.textContent = 'Permití ventanas emergentes o ejecutá ecar-print-bridge.ps1.';
    }
  });

  overlay.querySelector('#ecar-t58-serial-btn')?.addEventListener('click', async () => {
    if (statusEl) statusEl.textContent = 'Seleccioná el puerto USB/COM de la impresora...';
    try {
      await printViaWebSerial(escposBytes);
      if (statusEl) statusEl.textContent = 'Ticket ESC/POS impreso por puerto USB/Serial.';
      setTimeout(closeModal, 700);
    } catch (err: any) {
      if (statusEl) statusEl.textContent = err?.message || 'No se pudo imprimir por USB/Serial.';
    }
  });

  overlay.querySelector('#ecar-t58-driver-btn')?.addEventListener('click', () => {
    printViaBrowserDriver(opts, ticketInnerMarkup);
  });
}
