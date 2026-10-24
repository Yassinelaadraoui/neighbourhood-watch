import { describe, expect, it } from 'vitest';

import { areaWithNeighbours, buildHeatGrid, decodeBounds, geohash, heatColor } from '@/lib/geo';

describe('decodeBounds', () => {
  it('contains the point that was encoded', () => {
    const b = decodeBounds(geohash(51.752, -1.2577, 7));
    expect(b.latMin).toBeLessThanOrEqual(51.752);
    expect(b.latMax).toBeGreaterThanOrEqual(51.752);
    expect(b.lngMin).toBeLessThanOrEqual(-1.2577);
    expect(b.lngMax).toBeGreaterThanOrEqual(-1.2577);
  });
});

describe('areaWithNeighbours', () => {
  it('returns the cell and its 8 neighbours', () => {
    const area = geohash(51.752, -1.2577, 5);
    const cells = areaWithNeighbours(area);
    expect(cells).toHaveLength(9);
    expect(cells).toContain(area);
    expect(new Set(cells.map((c) => c.length))).toEqual(new Set([5]));
  });
});

describe('buildHeatGrid', () => {
  it('buckets nearby points together and scales intensity to the busiest cell', () => {
    const cells = buildHeatGrid(
      [
        { lat: 51.7501, lng: -1.2501, weight: 1 },
        { lat: 51.7502, lng: -1.2502, weight: 1 },
        { lat: 51.7601, lng: -1.2401, weight: 1 },
      ],
      0.05,
      20,
    );
    expect(cells).toHaveLength(2);
    const busiest = cells.find((c) => c.count === 2)!;
    const quiet = cells.find((c) => c.count === 1)!;
    expect(busiest.intensity).toBe(1);
    expect(quiet.intensity).toBeCloseTo(Math.sqrt(0.5));
    expect(busiest.coordinates).toHaveLength(4);
  });

  it('returns nothing for no points', () => {
    expect(buildHeatGrid([], 0.05)).toEqual([]);
  });
});

describe('heatColor', () => {
  it('goes from yellow to red', () => {
    expect(heatColor(0, 1)).toMatch(/^rgba\(253, 224, 71/);
    expect(heatColor(1, 1)).toMatch(/^rgba\(220, 38, 38/);
  });
});
