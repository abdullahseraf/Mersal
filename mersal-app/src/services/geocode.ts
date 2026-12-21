import * as Location from 'expo-location';

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  /** Short readable address for display and for the order. */
  label: string;
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const TIMEOUT_MS = 8000;

function shortLabel(displayName: string, fallback: string): string {
  const parts = displayName
    .split(/[,،]/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length ? parts.slice(0, 3).join('، ') : fallback;
}

async function viaNominatim(query: string): Promise<GeocodeResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url =
      `${NOMINATIM_URL}?format=jsonv2&limit=1&countrycodes=sy&accept-language=ar` +
      `&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'MersalApp/1.0' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { lat?: string; lon?: string; display_name?: string }[];
    const hit = rows?.[0];
    const latitude = Number(hit?.lat);
    const longitude = Number(hit?.lon);
    if (!hit || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return { latitude, longitude, label: shortLabel(hit.display_name ?? '', query) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function viaDevice(query: string): Promise<GeocodeResult | null> {
  try {
    const found = await Location.geocodeAsync(`${query}، سوريا`);
    const hit = found[0];
    if (!hit) return null;
    return { latitude: hit.latitude, longitude: hit.longitude, label: query };
  } catch {
    return null;
  }
}

/**
 * Finds a place in Syria by free text (neighbourhood, street, landmark).
 * OpenStreetMap Nominatim first, the device geocoder as a fallback.
 * Nominatim's public server is for light use — switch to a paid geocoder before a large launch.
 */
export async function searchPlace(query: string): Promise<GeocodeResult | null> {
  const q = query.trim();
  if (q.length < 2) return null;
  return (await viaNominatim(q)) ?? (await viaDevice(q));
}
