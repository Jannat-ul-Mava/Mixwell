import { describe, expect, it } from 'vitest';
import { appearance, mixHexes, solveRecipes, paintHex } from './mixer';
import { TEST_KIT } from './testKit';
import { deltaE2000, hexToLab, hexDeltaE, colourName } from './color';
import { canvasAreaCm2, canvasSizeValid, describeAmount, unitsFromCalibration, totalPaintMl } from './units';
import { findPaint, PAINT_LIST } from './paintList';
import { groundName } from './grounds';
import { extractPalette } from './palette';

describe('colour maths', () => {
  it('has zero difference between identical colours', () => {
    expect(hexDeltaE('#5A4A6B', '#5A4A6B')).toBeCloseTo(0, 5);
  });

  it('matches published CIEDE2000 reference pairs', () => {
    // Pair 1 from Sharma, Wu and Dalal (2005): expected 2.0425
    const d = deltaE2000([50, 2.6772, -79.7751], [50, 0, -82.7485]);
    expect(d).toBeCloseTo(2.0425, 3);
  });

  it('names colours in plain words', () => {
    expect(colourName('#1A1A1A')).toBe('Black');
    expect(colourName('#3E6A8A')).toMatch(/blue/i);
  });
});

describe('pigment mixing', () => {
  it('mixes blue and yellow paint to green, as pigments do', () => {
    const green = mixHexes([
      { hex: '#002185', weight: 0.5 },
      { hex: '#FCD200', weight: 0.5 }
    ]);
    const lab = hexToLab(green);
    expect(lab[1]).toBeLessThan(-10); // negative a* means green
  });

  it('finds a close recipe for a colour that is reachable from the kit', () => {
    const target = mixHexes([
      { hex: paintHex(TEST_KIT[1]), weight: 3 },
      { hex: paintHex(TEST_KIT[10]), weight: 1 }
    ]);
    const [best] = solveRecipes({ targetHex: target, paints: TEST_KIT, mode: 'opaque', groundHex: '#FFFFFF' });
    expect(best.deltaE).toBeLessThan(2);
  });

  it('keeps white out of watercolour recipes and uses water instead', () => {
    const [best] = solveRecipes({
      targetHex: '#9DB7D9',
      paints: TEST_KIT,
      mode: 'watercolour',
      groundHex: '#FFFFFF'
    });
    expect(best.parts.some((p) => p.paint.role === 'white')).toBe(false);
    expect(best.waterParts).toBeGreaterThan(0);
  });

  it('shows watercolour differently on different grounds', () => {
    const onWhite = appearance('#1470C8', '#FFFFFF', 'watercolour', 1, 3);
    const onBlack = appearance('#1470C8', '#1A1A1A', 'watercolour', 1, 3);
    expect(onWhite).not.toBe(onBlack);
    expect(hexToLab(onWhite)[0]).toBeGreaterThan(hexToLab(onBlack)[0]);
  });

  it('solves a recipe quickly enough to use on a phone', () => {
    const t0 = Date.now();
    solveRecipes({ targetHex: '#5A4A6B', paints: TEST_KIT, mode: 'watercolour', groundHex: '#B9B4AA' });
    expect(Date.now() - t0).toBeLessThan(8000);
  });
});

describe('amount words', () => {
  const units = unitsFromCalibration(3); // 0.25 ml per pea
  it('describes tiny, small and large tube amounts', () => {
    expect(describeAmount(0.05, 'tube', units)).toBe('a touch');
    expect(describeAmount(0.5, 'tube', units)).toBe('2 × pea-sized');
    expect(describeAmount(2, 'tube', units)).toBe('2 × bean-sized');
    expect(describeAmount(6, 'tube', units)).toBe('2 × walnut-sized');
    expect(describeAmount(15, 'tube', units)).toBe('30 cm ribbon');
  });
  it('uses drops for liquids and brushloads for water and pans', () => {
    expect(describeAmount(0.4, 'fluid', units)).toBe('8 drops');
    expect(describeAmount(1.5, 'water', units)).toBe('3 × brushload');
    expect(describeAmount(1, 'pan', units)).toBe('2 × brushload');
  });
  it('scales amounts when the user calibrates bigger squeezes', () => {
    const big = unitsFromCalibration(2);
    expect(big.peaMl).toBeCloseTo(0.375, 5);
  });
  it('estimates total paint for a canvas', () => {
    const ml = totalPaintMl({ widthCm: 30, heightCm: 40, coats: 2, thickness: 1, sparePercent: 20 });
    expect(ml).toBeCloseTo(21.6, 5);
  });
});

describe('canvas shapes', () => {
  it('works out the painted area of each shape', () => {
    expect(canvasAreaCm2('rectangle', 30, 40)).toBe(1200);
    expect(canvasAreaCm2('square', 30, 999)).toBe(900); // a square ignores the second number
    expect(canvasAreaCm2('circle', 40, 999)).toBeCloseTo(1256.64, 1); // diameter 40
    expect(canvasAreaCm2('oval', 30, 40)).toBeCloseTo(942.48, 1);
    expect(canvasAreaCm2('triangle', 40, 30)).toBe(600);
  });
  it('needs less paint for a round canvas than a square one of the same width', () => {
    const base = { widthCm: 40, heightCm: 40, coats: 2, thickness: 1 as const, sparePercent: 20 };
    const square = totalPaintMl({ ...base, shape: 'square' });
    const circle = totalPaintMl({ ...base, shape: 'circle' });
    expect(circle / square).toBeCloseTo(Math.PI / 4, 5);
  });
  it('still gives the old answer for a rectangle when no shape is given', () => {
    expect(totalPaintMl({ widthCm: 30, heightCm: 40, coats: 2, thickness: 1, sparePercent: 20 })).toBeCloseTo(21.6, 5);
  });
  it('only asks for the sizes a shape needs', () => {
    expect(canvasSizeValid('circle', 30, 0)).toBe(true); // height is not used
    expect(canvasSizeValid('rectangle', 30, 0)).toBe(false);
    expect(canvasSizeValid('square', 3, 3)).toBe(false); // too small
    expect(canvasSizeValid('triangle', 500, 20)).toBe(false); // too big
  });
});

describe('paint list and canvas colours', () => {
  it('finds a paint by name, ignoring case and punctuation', () => {
    expect(findPaint('cadmium  RED')?.hex).toBe('#D3202A');
    expect(findPaint("paynes grey")).toBeUndefined(); // exact names only, the list is for suggestions
    expect(findPaint("Payne's Grey")?.role).toBe('colour');
    expect(findPaint('')).toBeUndefined();
    expect(PAINT_LIST.every((p) => /^#[0-9A-F]{6}$/.test(p.hex))).toBe(true);
  });
  it('names canvas colours', () => {
    expect(groundName('#ffffff')).toBe('White gesso');
    expect(groundName('#123456')).toMatch(/^Custom/);
  });
});

describe('palette extraction', () => {
  it('finds the main colours and their share of the picture', () => {
    const w = 40;
    const h = 40;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const top = y < 30; // 75% blue, 25% orange
        data[i] = top ? 30 : 240;
        data[i + 1] = top ? 90 : 140;
        data[i + 2] = top ? 200 : 30;
        data[i + 3] = 255;
      }
    }
    const palette = extractPalette({ data, width: w, height: h }, 2);
    expect(palette).toHaveLength(2);
    expect(palette[0].coverage).toBeCloseTo(0.75, 1);
    expect(palette[1].coverage).toBeCloseTo(0.25, 1);
  });

  it('places each colour marker inside its own area, not in a corner', () => {
    const w = 60;
    const h = 60;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const top = y < 30; // top half is one flat colour, bottom half another
        data[i] = top ? 30 : 240;
        data[i + 1] = top ? 90 : 140;
        data[i + 2] = top ? 200 : 30;
        data[i + 3] = 255;
      }
    }
    const palette = extractPalette({ data, width: w, height: h }, 2);
    for (const c of palette) {
      expect(c.x).toBeGreaterThan(0.25);
      expect(c.x).toBeLessThan(0.75);
    }
  });
});
