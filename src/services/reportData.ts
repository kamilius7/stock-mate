import * as XLSX from 'xlsx';
import type { Database, Sale } from '../types/models';
import { dateTime, needsRestocking, stockStatus, summary } from './calculations';

export type Row = (string | number)[];

/** Sale-detail rows for a period: one row per sold line, receipt context included. */
export function salesRows(sales: Sale[]): Row[] {
  return [
    ['Receipt', 'Date', 'Product', 'Quantity', 'Unit price (XAF)', 'Unit cost (XAF)', 'Line total (XAF)', 'Sale total (XAF)', 'Payment method'],
    ...sales.flatMap(s => s.lines.map(l => [s.receiptNumber, dateTime(s.timestamp), l.name, l.quantity, l.unitPrice, l.unitCost ?? '', l.lineTotal, s.total, s.paymentMethod] as Row)),
  ];
}

/** Current stock position: one row per product. */
export function stockRows(db: Database): Row[] {
  return [
    ['Product', 'Category', 'SKU / barcode', 'Price (XAF)', 'Cost (XAF)', 'In stock', 'Low-stock threshold', 'Status', 'Stock value (XAF)'],
    ...db.products.map(p => [p.name, p.category, p.sku, p.price, p.cost ?? '', p.quantity, p.threshold, stockStatus(p), (p.cost ?? 0) * p.quantity] as Row),
  ];
}

/** Headline numbers for the period plus the stock position. */
export function summaryRows(db: Database, sales: Sale[], periodLabel: string): Row[] {
  const totals = summary(sales);
  const units = db.products.reduce((n, p) => n + p.quantity, 0);
  const stockValue = db.products.reduce((sum, p) => sum + (p.cost ?? 0) * p.quantity, 0);
  return [
    ['StockMate report'], [db.shop.name], [`Period: ${periodLabel}`], [`Generated: ${dateTime(new Date().toISOString())}`], [],
    ['Revenue (XAF)', totals.revenue],
    ['Sales', totals.count],
    ['Items sold', totals.items],
    ['Estimated gross profit (XAF)', totals.profit === null ? 'Incomplete — purchase costs missing' : totals.profit],
    ['Average sale (XAF)', totals.count ? Math.round(totals.revenue / totals.count) : 0], [],
    ['Products', db.products.length],
    ['Units on hand', units],
    ['Stock value at cost (XAF)', stockValue],
    ['Low stock', db.products.filter(needsRestocking).length],
    ['Out of stock', db.products.filter(p => p.quantity === 0).length],
  ];
}

/** RFC-4180-ish CSV with a UTF-8 BOM so Excel shows accented names correctly. */
export function toCsv(rows: Row[]): string {
  return '﻿' + rows.map(r => r.map(cell => {
    const s = String(cell ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\r\n');
}

/** A real .xlsx workbook: Summary + Sales + Stock sheets. */
export function buildWorkbook(db: Database, sales: Sale[], periodLabel: string): Uint8Array {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows(db, sales, periodLabel)), 'Summary');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(salesRows(sales)), 'Sales');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(stockRows(db)), 'Stock');
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as Uint8Array;
}

