import { distanceBetween, geohashForLocation } from 'geofire-common';

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

export const AREA_PRECISION = 5;

export function geohash(lat: number, lng: number, precision = 10) {
  return geohashForLocation([lat, lng], precision);
}

export function areaFor(lat: number, lng: number) {
  return geohash(lat, lng, AREA_PRECISION);
}

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  return distanceBetween([a.lat, a.lng], [b.lat, b.lng]) * 1000;
}

/** Returns the bounding box of a geohash cell. */
export function decodeBounds(hash: string) {
  let even = true;
  let latMin = -90;
  let latMax = 90;
  let lngMin = -180;
  let lngMax = 180;
  for (const char of hash) {
    const value = BASE32.indexOf(char);
    if (value < 0) throw new Error(`Invalid geohash character "${char}"`);
    for (let bit = 4; bit >= 0; bit--) {
      const on = (value >> bit) & 1;
      if (even) {
        const mid = (lngMin + lngMax) / 2;
        if (on) lngMin = mid;
        else lngMax = mid;
      } else {
        const mid = (latMin + latMax) / 2;
        if (on) latMin = mid;
        else latMax = mid;
      }
      even = !even;
    }
  }
  return { latMin, latMax, lngMin, lngMax };
}

/** The cell itself plus its 8 neighbours, so a feed is not cut off at a cell edge. */
export function areaWithNeighbours(hash: string) {
  const { latMin, latMax, lngMin, lngMax } = decodeBounds(hash);
  const dLat = latMax - latMin;
  const dLng = lngMax - lngMin;
  const lat = (latMin + latMax) / 2;
  const lng = (lngMin + lngMax) / 2;
  const cells = new Set<string>();
  for (const i of [-1, 0, 1]) {
    for (const j of [-1, 0, 1]) {
      const nLat = Math.max(-89.999, Math.min(89.999, lat + i * dLat));
      let nLng = lng + j * dLng;
      if (nLng > 180) nLng -= 360;
      if (nLng < -180) nLng += 360;
      cells.add(geohash(nLat, nLng, hash.length));
    }
  }
  return [...cells];
}

export type HeatPoint = { lat: number; lng: number; weight: number };

export type HeatCell = {
  key: string;
  count: number;
  intensity: number;
  coordinates: { latitude: number; longitude: number }[];
};

/**
 * Buckets points into a square grid sized to the visible map, so the heat layer
 * renders the same way on Apple Maps and Google Maps.
 */
export function buildHeatGrid(points: HeatPoint[], latitudeDelta: number, cellsAcross = 22): HeatCell[] {
  if (points.length === 0) return [];
  const size = Math.max(latitudeDelta / cellsAcross, 0.0008);
  const buckets = new Map<string, { row: number; col: number; weight: number; count: number }>();
  for (const p of points) {
    const row = Math.floor(p.lat / size);
    const col = Math.floor(p.lng / size);
    const key = `${row}:${col}`;
    const bucket = buckets.get(key) ?? { row, col, weight: 0, count: 0 };
    bucket.weight += p.weight;
    bucket.count += 1;
    buckets.set(key, bucket);
  }
  const max = Math.max(...[...buckets.values()].map((b) => b.weight));
  return [...buckets.entries()].map(([key, b]) => {
    const south = b.row * size;
    const west = b.col * size;
    return {
      key,
      count: b.count,
      // sqrt keeps a single hotspot from washing out everything else
      intensity: Math.sqrt(b.weight / max),
      coordinates: [
        { latitude: south, longitude: west },
        { latitude: south + size, longitude: west },
        { latitude: south + size, longitude: west + size },
        { latitude: south, longitude: west + size },
      ],
    };
  });
}

const HEAT_STOPS = [
  { at: 0, rgb: [253, 224, 71] },
  { at: 0.5, rgb: [249, 115, 22] },
  { at: 1, rgb: [220, 38, 38] },
] as const;

export function heatColor(intensity: number, alpha = 0.55) {
  const t = Math.min(1, Math.max(0, intensity));
  const upper = HEAT_STOPS.findIndex((s) => s.at >= t);
  const hi = HEAT_STOPS[Math.max(upper, 1)];
  const lo = HEAT_STOPS[Math.max(upper, 1) - 1];
  const f = (t - lo.at) / (hi.at - lo.at);
  const [r, g, b] = lo.rgb.map((c, i) => Math.round(c + (hi.rgb[i] - c) * f));
  return `rgba(${r}, ${g}, ${b}, ${alpha * (0.45 + 0.55 * t)})`;
}
