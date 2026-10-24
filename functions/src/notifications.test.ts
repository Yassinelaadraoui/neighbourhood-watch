import { describe, expect, it, vi } from 'vitest';

vi.mock('./app.js', () => ({ db: {} }));
vi.mock('./push.js', () => ({ sendPush: vi.fn() }));

const { formatDistance, wantsAlert } = await import('./alerts.js');
const { summarise } = await import('./digest.js');

describe('wantsAlert', () => {
  const user = {
    homeLat: 0,
    homeLng: 0,
    alertRadiusM: 500,
    alertCategories: ['litter', 'crime'],
    pushTokens: ['ExponentPushToken[x]'],
    verifiedAt: {},
  };

  it('respects radius and categories', () => {
    expect(wantsAlert(user, 'litter', 400)).toBe(true);
    expect(wantsAlert(user, 'litter', 600)).toBe(false);
    expect(wantsAlert(user, 'pothole', 100)).toBe(false);
  });

  it('skips residents without a device or a verified home', () => {
    expect(wantsAlert({ ...user, pushTokens: [] }, 'litter', 100)).toBe(false);
    expect(wantsAlert({ ...user, verifiedAt: null }, 'litter', 100)).toBe(false);
  });
});

describe('formatDistance', () => {
  it('rounds for notification titles', () => {
    expect(formatDistance(12)).toBe('50 m');
    expect(formatDistance(320)).toBe('300 m');
    expect(formatDistance(1530)).toBe('1.5 km');
  });
});

describe('summarise', () => {
  const r = (category: string, status = 'open') => ({ lat: 0, lng: 0, category, status, source: 'resident' });

  it('returns null for a quiet week', () => {
    expect(summarise([])).toBeNull();
  });

  it('lists categories by count and mentions resolved issues', () => {
    expect(summarise([r('pothole'), r('litter'), r('pothole', 'resolved')])).toBe(
      '2 road issues and 1 litter report reported near you. 1 already resolved.',
    );
  });
});
