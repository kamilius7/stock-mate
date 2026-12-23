import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Database, Sale } from '../types/models';
import { buildWorkbook, salesRows, toCsv } from './reportData';

/** Hand the finished file to the user: browser download on web, system share sheet natively. */
async function deliver(name: string, content: string | Uint8Array, mime: string): Promise<string> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content as BlobPart], { type: mime }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
    return 'Report downloaded.';
  }
  const file = new File(Paths.cache, name);
  try { if (file.exists) file.delete(); } catch { /* a stale cache file must not block the export */ }
  file.write(content);
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: 'Save or open your report' });
  return 'Report file created.';
}

/** Build and deliver the report for the selected period in the chosen format. */
export async function downloadReport(db: Database, sales: Sale[], periodLabel: string, format: 'csv' | 'xlsx'): Promise<string> {
  const stamp = new Date().toISOString().slice(0, 10);
  const slug = periodLabel.toLowerCase().replace(/\s+/g, '-');
  if (format === 'csv') {
    return deliver(`stockmate-sales-${slug}-${stamp}.csv`, toCsv(salesRows(sales)), 'text/csv');
  }
  return deliver(`stockmate-report-${slug}-${stamp}.xlsx`, buildWorkbook(db, sales, periodLabel), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
