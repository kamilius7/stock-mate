import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { newId } from './inventory';

/**
 * Product photos: picked from the camera or library, compressed, and copied
 * into app-private storage. No upload, no shared-storage access. On web the
 * picked image is kept as-is (session preview only).
 */
export async function pickProductPhoto(source: 'camera' | 'library'): Promise<string | null> {
  if (source === 'camera') {
    if (Platform.OS === 'web') throw new Error('Taking photos needs the Android or iOS app. Choose from the library here.');
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Camera access is off. Allow it in your device settings to take product photos.');
  }
  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync({ quality: 0.6, allowsEditing: true, aspect: [1, 1] })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: true, aspect: [1, 1] });
  if (result.canceled || !result.assets?.length) return null;
  const uri = result.assets[0].uri;
  if (Platform.OS === 'web') return uri;
  const dir = new Directory(Paths.document, 'product-photos');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, `${newId()}.jpg`);
  new File(uri).copy(file);
  return file.uri;
}

/** Best-effort cleanup when a photo is replaced, removed, or its product is deleted. */
export function deleteProductPhoto(uri?: string): void {
  if (!uri || Platform.OS === 'web') return;
  try { const file = new File(uri); if (file.exists) file.delete(); } catch { /* a leftover photo file is harmless */ }
}
