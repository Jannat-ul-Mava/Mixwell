import { describe, expect, it } from 'vitest';
import { HARMONIES, WHEEL, harmonyColours, nearestWheelIndex, variations } from './wheel';
import { hexToLab } from './color';

const h = (id: string) => HARMONIES.find((x) => x.id === id)!;
const names = (id: string, base: number) => harmonyColours(h(id), base).map((c) => c.name);

describe('colour wheel', () => {
  it('has 12 steps: 3 primary, 3 secondary, 6 tertiary', () => {
    expect(WHEEL).toHaveLength(12);
    expect(WHEEL.filter((w) => w.kind === 'primary')).toHaveLength(3);
    expect(WHEEL.filter((w) => w.kind === 'secondary')).toHaveLength(3);
    expect(WHEEL.filter((w) => w.kind === 'tertiary')).toHaveLength(6);
  });
  it('painter opposites: red-green, blue-orange, yellow-violet', () => {
    expect(names('complementary', 4)).toEqual(['Red', 'Green']);
    expect(names('complementary', 8)).toEqual(['Blue', 'Orange']);
    expect(names('complementary', 0)).toEqual(['Yellow', 'Violet']);
  });
  it('harmony sizes and wrap-around', () => {
    expect(harmonyColours(h('analogous'), 0).map((c) => c.index)).toEqual([11, 0, 1]);
    expect(harmonyColours(h('triadic'), 0)).toHaveLength(3);
    expect(harmonyColours(h('tetradic'), 0)).toHaveLength(4);
    expect(harmonyColours(h('split'), 0).map((c) => c.index)).toEqual([0, 5, 7]);
    expect(harmonyColours(h('monochromatic'), 4)).toHaveLength(4);
  });
  it('tints are lighter, shades darker, tones duller', () => {
    const base = '#D6232B';
    const v = variations(base);
    const L = (x: string) => hexToLab(x)[0];
    const C = (x: string) => Math.hypot(hexToLab(x)[1], hexToLab(x)[2]);
    expect(L(v.tints[3].hex)).toBeGreaterThan(L(base));
    expect(L(v.shades[3].hex)).toBeLessThan(L(base));
    expect(C(v.tones[3].hex)).toBeLessThan(C(base));
  });
  it('finds the nearest wheel colour, and nothing for greys', () => {
    expect(nearestWheelIndex('#D6232B')).toBe(4);
    expect(nearestWheelIndex('#1D5FB5')).toBe(8);
    expect(nearestWheelIndex('#808080')).toBeNull();
    expect(nearestWheelIndex('#FFFFFF')).toBeNull();
  });
});
