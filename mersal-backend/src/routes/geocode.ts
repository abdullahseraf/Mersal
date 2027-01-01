import { Router } from 'express';
import { z } from 'zod';

const router = Router();

interface GeocodeHit {
  latitude: number;
  longitude: number;
  label: string;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const cache = new Map<string, { value: GeocodeHit | null; expiresAt: number }>();

function shortLabel(displayName: string, fallback: string): string {
  const parts = displayName
    .split(/[,،]/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length ? parts.slice(0, 3).join('، ') : fallback;
}

router.get('/', async (req, res, next) => {
  try {
    const q = z.string().trim().min(2).max(120).parse(req.query.q);
    const key = q.toLowerCase();
    const now = Date.now();
    const cached = cache.get(key);
    if (cached && cached.expiresAt > now) {
      res.json({ result: cached.value, cached: true });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let hit: GeocodeHit | null = null;
    try {
      const url =
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=sy&accept-language=ar` +
        `&q=${encodeURIComponent(q)}`;
      const upstream = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'MersalDeliveryApp/1.0 (support@mersal.sy)',
        },
        signal: controller.signal,
      });
      if (upstream.ok) {
        const rows = (await upstream.json()) as {
          lat?: string;
          lon?: string;
          display_name?: string;
        }[];
        const first = rows?.[0];
        const latitude = Number(first?.lat);
        const longitude = Number(first?.lon);
        if (first && Number.isFinite(latitude) && Number.isFinite(longitude)) {
          hit = {
            latitude,
            longitude,
            label: shortLabel(first.display_name ?? '', q),
          };
        }
      }
    } finally {
      clearTimeout(timer);
    }

    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(key, { value: hit, expiresAt: now + CACHE_TTL_MS });
    res.json({ result: hit, cached: false });
  } catch (err) {
    next(err);
  }
});

export default router;
