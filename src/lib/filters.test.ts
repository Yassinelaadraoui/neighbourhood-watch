import { Timestamp } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';

import { filterReports, heatWeight } from '@/lib/filters';
import type { Report } from '@/lib/types';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 9, 24);

function report(partial: Partial<Report>): Report {
  return {
    id: 'r',
    category: 'litter',
    description: '',
    lat: 0,
    lng: 0,
    geohash: '',
    area: '',
    photoPath: null,
    photoUrl: null,
    status: 'open',
    source: 'resident',
    authorId: 'u',
    authorName: 'U',
    createdAt: Timestamp.fromMillis(NOW - DAY),
    confirmations: 0,
    flagCount: 0,
    hidden: false,
    moderation: 'ok',
    ...partial,
  };
}

describe('filterReports', () => {
  it('filters by category and time window', () => {
    const reports = [
      report({ id: 'a' }),
      report({ id: 'b', category: 'crime' }),
      report({ id: 'c', createdAt: Timestamp.fromMillis(NOW - 40 * DAY) }),
    ];
    expect(filterReports(reports, new Set(['litter']), '30d', NOW).map((r) => r.id)).toEqual(['a']);
    expect(filterReports(reports, new Set(['litter']), '3m', NOW).map((r) => r.id)).toEqual(['a', 'c']);
  });
});

describe('heatWeight', () => {
  it('weights confirmed reports up and resolved ones down', () => {
    expect(heatWeight(report({}))).toBe(1);
    expect(heatWeight(report({ confirmations: 2 }))).toBeCloseTo(1.6);
    expect(heatWeight(report({ confirmations: 50 }))).toBeCloseTo(4);
    expect(heatWeight(report({ status: 'resolved', confirmations: 5 }))).toBe(0.25);
  });
});
