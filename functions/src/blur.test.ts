import { describe, expect, it } from 'vitest';

import { boxFromVertices, toBlurRegions } from './blur.js';

describe('toBlurRegions', () => {
  it('pads boxes and clamps them to the image', () => {
    const [region] = toBlurRegions([{ left: 0, top: 10, width: 100, height: 50 }], 110, 70);
    expect(region).toEqual({ left: 0, top: 0, width: 110, height: 70 });
  });

  it('drops boxes that end up outside the image', () => {
    expect(toBlurRegions([{ left: 500, top: 500, width: 10, height: 10 }], 100, 100)).toEqual([]);
  });
});

describe('boxFromVertices', () => {
  it('scales normalised vertices to pixels', () => {
    const box = boxFromVertices([{ x: 0.1, y: 0.2 }, { x: 0.5, y: 0.2 }, { x: 0.5, y: 0.6 }, { x: 0.1, y: 0.6 }], 1000, 500);
    expect(box).toEqual({ left: 100, top: 100, width: 400, height: 200 });
  });

  it('treats missing coordinates as 0, as Vision omits zero values', () => {
    expect(boxFromVertices([{ y: 5 }, { x: 10, y: 5 }, { x: 10, y: 20 }, { y: 20 }])).toEqual({
      left: 0,
      top: 5,
      width: 10,
      height: 15,
    });
  });
});
