import * as ImagePicker from 'expo-image-picker';

export type PickImageResult =
  | { status: 'ok'; dataUrl: string }
  | { status: 'cancelled' }
  | { status: 'denied' }
  | { status: 'error' };

/** Opens the photo library and returns the chosen image as a compressed data URL. */
export async function pickImageDataUrl(): Promise<PickImageResult> {
  try {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return { status: 'denied' };
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.35,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return { status: 'cancelled' };
    const asset = result.assets[0];
    const dataUrl = asset.base64
      ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`
      : asset.uri;
    return { status: 'ok', dataUrl };
  } catch {
    return { status: 'error' };
  }
}
