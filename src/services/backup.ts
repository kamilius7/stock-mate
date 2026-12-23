import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import type { Database } from '../types/models';

const MIME = 'application/json';

/**
 * Write the full shop snapshot to a JSON file and hand it to the system share
 * sheet so the owner can save it anywhere (Drive, WhatsApp, email, another
 * phone). Manual sync: no servers, no internet permission. On web it becomes
 * a plain browser download.
 */
export async function exportBackup(db: Database): Promise<string> {
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `stockmate-backup-${stamp}.json`;
  const json = JSON.stringify(db, null, 2);
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: MIME }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
    return 'Backup downloaded.';
  }
  const file = new File(Paths.cache, name);
  try { if (file.exists) file.delete(); } catch { /* a stale cache file must not block the export */ }
  file.write(json);
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, { mimeType: MIME, dialogTitle: 'Save your StockMate backup' });
  return 'Backup file created — keep it somewhere safe.';
}

/**
 * Open the system file picker and parse the chosen backup file. Returns the
 * parsed value (still unvalidated — the repository validates before writing),
 * or null when the user cancels.
 */
export async function pickBackupFile(): Promise<unknown | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: [MIME, 'text/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true, multiple: false });
  if (picked.canceled || !picked.assets?.length) return null;
  const asset = picked.assets[0];
  let text: string;
  if (Platform.OS === 'web') {
    text = asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text();
  } else {
    text = await new File(asset.uri).text();
  }
  try { return JSON.parse(text) as unknown; } catch { throw new Error('That file is not readable JSON. Choose the StockMate backup file.'); }
}
