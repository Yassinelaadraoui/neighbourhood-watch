import { describe, expect, it, vi } from 'vitest';

vi.mock('./app.js', () => ({ db: {} }));

const { parseLaunchArea, polyParam, quarter, toReport } = await import('./police-uk.js');

describe('parseLaunchArea', () => {
  it('builds a bounding box around the launch point', () => {
    const b = parseLaunchArea('51.75, -1.25, 2')!;
    expect(b.north - b.south).toBeCloseTo(4 / 111, 5);
    expect(b.east).toBeGreaterThan(-1.25);
    expect(b.west).toBeLessThan(-1.25);
  });

  it('rejects missing or invalid values', () => {
    expect(parseLaunchArea('')).toBeNull();
    expect(parseLaunchArea('51.75,-1.25,0')).toBeNull();
  });
});

describe('polygon helpers', () => {
  const bounds = { south: 51, west: -2, north: 52, east: -1 };

  it('formats a closed lat,lng poly for police.uk', () => {
    expect(polyParam(bounds)).toBe('52.00000,-2.00000:52.00000,-1.00000:51.00000,-1.00000:51.00000,-2.00000');
  });

  it('splits an area into four quarters that cover it', () => {
    const parts = quarter(bounds);
    expect(parts).toHaveLength(4);
    expect(Math.min(...parts.map((p) => p.south))).toBe(51);
    expect(Math.max(...parts.map((p) => p.east))).toBe(-1);
  });
});

describe('toReport', () => {
  const base = {
    id: 123,
    persistent_id: 'abc',
    category: 'burglary',
    month: '2026-08',
    location: { latitude: '51.7520', longitude: '-1.2577', street: { name: 'On or near High Street' } },
  };

  it('maps crimes and keeps the police category', () => {
    const { id, data } = toReport(base);
    expect(id).toBe('police_abc');
    expect(data.category).toBe('crime');
    expect(data.policeCategory).toBe('Burglary');
    expect(data.source).toBe('police_uk');
    expect(data.geohash).toHaveLength(10);
    expect(data.area).toBe(data.geohash.slice(0, 5));
    expect(data.createdAt.toDate().toISOString()).toBe('2026-08-01T00:00:00.000Z');
  });

  it('maps antisocial behaviour, which has no persistent id', () => {
    const { id, data } = toReport({ ...base, persistent_id: '', category: 'anti-social-behaviour' });
    expect(id).toBe('police_123');
    expect(data.category).toBe('asb');
  });
});
