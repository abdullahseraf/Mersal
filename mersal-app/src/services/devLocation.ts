export interface Coords {
  latitude: number;
  longitude: number;
}

/**
 * Development-only fake courier location, e.g. EXPO_PUBLIC_MOCK_COURIER_LOCATION=33.5138,36.2765
 * Lets you test the coverage radius from anywhere. Always null in release builds.
 */
export function getMockCourierCoords(): Coords | null {
  if (!__DEV__) return null;
  const raw: string | undefined = process.env.EXPO_PUBLIC_MOCK_COURIER_LOCATION;
  if (!raw) return null;
  const [latitude, longitude] = raw.split(",").map((v: string) => Number(v.trim()));
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}
