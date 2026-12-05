import { describe, expect, it } from 'vitest';

import { checkText, shouldAutoHide } from './moderation.js';

const codes = (text: string) => checkText(text).map((i) => i.code);

describe('checkText', () => {
  it('allows ordinary issue descriptions', () => {
    expect(codes('Large pothole outside the bakery on High Street, nearly lost a wheel')).toEqual([]);
    expect(codes('Someone dumped a mattress by the bins again')).toEqual([]);
  });

  it('flags contact details', () => {
    expect(codes('call me on 07700 900123')).toContain('phone');
    expect(codes('ring +44 7700 900123')).toContain('phone');
    expect(codes('email jo.bloggs+x@example.co.uk')).toContain('email');
  });

  it('flags number plates', () => {
    expect(codes('the car was AB12 CDE')).toContain('plate');
    expect(codes('the car was ab12cde')).toContain('plate');
  });

  it('flags naming and locating individuals', () => {
    expect(codes('Mr Smith keeps doing this')).toContain('named_person');
    expect(codes('the lad who lives at number 12')).toContain('address_accusation');
    expect(codes('it was @some_user again')).toContain('handle');
  });
});

describe('shouldAutoHide', () => {
  it('hides at the threshold unless a moderator approved it', () => {
    expect(shouldAutoHide(2, 'ok')).toBe(false);
    expect(shouldAutoHide(3, 'ok')).toBe(true);
    expect(shouldAutoHide(9, 'approved')).toBe(false);
  });
});
