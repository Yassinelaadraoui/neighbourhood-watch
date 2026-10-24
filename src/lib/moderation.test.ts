import { describe, expect, it } from 'vitest';

import { checkText as serverCheck } from '../../functions/src/moderation';
import { checkText } from '@/lib/moderation';

const SAMPLES = [
  'Big pothole on Church Lane',
  'call 07700 900123',
  'mail me at a@b.com',
  'van reg AB12 CDE',
  'Mrs Jones again',
  'he lives at number 4',
  'ask @someone',
];

describe('client moderation', () => {
  it('matches the server rules so users are warned before the server hides a post', () => {
    for (const text of SAMPLES) {
      expect(checkText(text).map((i) => i.code)).toEqual(serverCheck(text).map((i) => i.code));
    }
  });

  it('rejects empty and overlong text', () => {
    expect(checkText('   ').map((i) => i.code)).toEqual(['empty']);
    expect(checkText('x'.repeat(1001)).map((i) => i.code)).toEqual(['too_long']);
  });
});
