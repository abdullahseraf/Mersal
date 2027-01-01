import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export type PickImageResult =
  | { status: 'ok'; dataUrl: string }
  | { status: 'cancelled' }
  | { status: 'denied' }
  | { status: 'error' };

const MAX_DATA_URL_LENGTH = 420_000;

/**
 * On web, expo-image-picker ignores `quality` and returns the raw file.
 * Draw it onto a canvas and step down size/quality until it fits comfortably under the API limit.
 */
async function compressImageOnWeb(src: string): Promise<string> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return src;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const steps = [
        { maxDim: 1024, quality: 0.72 },
        { maxDim: 800, quality: 0.6 },
        { maxDim: 640, quality: 0.5 },
        { maxDim: 480, quality: 0.4 },
      ];
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(src);
        return;
      }

      let best = src;
      for (const step of steps) {
        const scale = Math.min(1, step.maxDim / Math.max(img.width, img.height, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const out = canvas.toDataURL('image/jpeg', step.quality);
        best = out;
        if (out.length <= MAX_DATA_URL_LENGTH) {
          resolve(out);
          return;
        }
      }
      resolve(best);
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/** Opens the photo library and returns the chosen image as a compressed JPEG/PNG data URL. */
export async function pickImageDataUrl(options?: { aspect?: [number, number] }): Promise<PickImageResult> {
  try {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return { status: 'denied' };
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      ...(options?.aspect ? { aspect: options.aspect } : {}),
      quality: 0.35,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return { status: 'cancelled' };
    const asset = result.assets[0];
    let dataUrl = asset.base64
      ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`
      : asset.uri;

    if (Platform.OS === 'web') {
      dataUrl = await compressImageOnWeb(dataUrl);
    }

    return { status: 'ok', dataUrl };
  } catch {
    return { status: 'error' };
  }
}
