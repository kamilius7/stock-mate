import * as Print from 'expo-print';
import type { Sale } from '../types/models';
import { dateTime, money } from './calculations';

/** Escape user-entered text before it goes into the print HTML. */
function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Thermal-printer-friendly receipt markup: narrow 80mm-style column, monospace,
 * black on white, dashed separators — prints cleanly from the system print
 * dialog (Bluetooth/USB thermal printers via Android print services, AirPrint
 * on iOS) and saves as PDF from the same dialog.
 */
export function receiptHtml(sale: Sale): string {
  const lines = sale.lines.map(l => `
    <div class="item">${esc(l.name)}</div>
    <div class="row"><span>${l.quantity} × ${esc(money(l.unitPrice))}</span><span class="b">${esc(money(l.lineTotal))}</span></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { margin: 8mm; }
    body { font-family: 'Courier New', monospace; width: 72mm; margin: 0 auto; font-size: 12px; color: #000; }
    .center { text-align: center; } .row { display: flex; justify-content: space-between; gap: 8px; }
    .b { font-weight: bold; } .item { margin-top: 6px; }
    h1 { font-size: 16px; margin: 0 0 2px; } p { margin: 2px 0; }
    hr { border: none; border-top: 1px dashed #000; margin: 8px 0; }
    .demo { font-weight: bold; border: 1px solid #000; display: inline-block; padding: 2px 6px; margin-top: 4px; }
  </style></head><body>
    <div class="center">
      <h1>${esc(sale.shop.name)}</h1>
      ${sale.shop.contact ? `<p>${esc(sale.shop.contact)}</p>` : ''}
      ${sale.shop.address ? `<p>${esc(sale.shop.address)}</p>` : ''}
      <p class="b">${esc(sale.receiptNumber)}</p>
      <p>${esc(dateTime(sale.timestamp))}</p>
      ${sale.demo ? '<p class="demo">DEMO RECEIPT — SAMPLE DATA</p>' : ''}
    </div>
    <hr>
    ${lines}
    <hr>
    <div class="row"><span>Subtotal</span><span>${esc(money(sale.subtotal))}</span></div>
    <div class="row b"><span>TOTAL</span><span>${esc(money(sale.total))}</span></div>
    <hr>
    <div class="row"><span>Payment method</span><span>${esc(sale.paymentMethod)}</span></div>
    <p class="center" style="margin-top:10px">Thank you for shopping local.</p>
  </body></html>`;
}

/** Open the system print dialog with the receipt (works with thermal printers; can also save as PDF). */
export async function printReceipt(sale: Sale): Promise<void> {
  await Print.printAsync({ html: receiptHtml(sale) });
}
