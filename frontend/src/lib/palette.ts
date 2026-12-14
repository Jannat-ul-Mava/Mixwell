import { rgbToHex, rgbToLab, type Lab, type RGB } from './color';

export interface PixelImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface PaletteColour {
  hex: string;
  /** Share of the picture, 0 to 1. */
  coverage: number;
  /** A point in the picture with this colour, as 0 to 1 across and down. */
  x: number;
  y: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dist2(a: Lab, b: Lab): number {
  const dl = a[0] - b[0];
  const da = a[1] - b[1];
  const db = a[2] - b[2];
  return dl * dl + da * da + db * db;
}

/**
 * Groups the picture into k main colours with k-means in Lab space.
 * Pixels are sampled on an even grid so coverage matches area.
 */
export function extractPalette(img: PixelImage, k: number, seed = 7): PaletteColour[] {
  const { data, width, height } = img;
  const target = 16000;
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / target)));
  const labs: Lab[] = [];
  const rgbs: RGB[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      const rgb: RGB = [data[i], data[i + 1], data[i + 2]];
      rgbs.push(rgb);
      labs.push(rgbToLab(rgb));
      xs.push(x / Math.max(1, width - 1));
      ys.push(y / Math.max(1, height - 1));
    }
  }
  const n = labs.length;
  if (n === 0) return [];
  const kk = Math.min(k, n);
  const rand = mulberry32(seed);

  // k-means++ start
  const centres: Lab[] = [labs[Math.floor(rand() * n)]];
  const d2 = new Float64Array(n).fill(Infinity);
  while (centres.length < kk) {
    const last = centres[centres.length - 1];
    let total = 0;
    for (let i = 0; i < n; i++) {
      const d = dist2(labs[i], last);
      if (d < d2[i]) d2[i] = d;
      total += d2[i];
    }
    if (total === 0) break;
    let r = rand() * total;
    let pick = n - 1;
    for (let i = 0; i < n; i++) {
      r -= d2[i];
      if (r <= 0) {
        pick = i;
        break;
      }
    }
    centres.push(labs[pick]);
  }

  const assign = new Int32Array(n);
  for (let iter = 0; iter < 14; iter++) {
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centres.length; c++) {
        const d = dist2(labs[i], centres[c]);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (assign[i] !== best) {
        assign[i] = best;
        moved++;
      }
    }
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      const s = sums[assign[i]];
      s[0] += labs[i][0];
      s[1] += labs[i][1];
      s[2] += labs[i][2];
      s[3]++;
    }
    for (let c = 0; c < centres.length; c++) {
      if (sums[c][3] > 0) {
        centres[c] = [sums[c][0] / sums[c][3], sums[c][1] / sums[c][3], sums[c][2] / sums[c][3]];
      }
    }
    if (moved === 0 && iter > 0) break;
  }

  const out: PaletteColour[] = [];
  for (let c = 0; c < centres.length; c++) {
    let count = 0;
    const sum: RGB = [0, 0, 0];
    let nearestD = Infinity;
    let mx = 0;
    let my = 0;
    for (let i = 0; i < n; i++) {
      if (assign[i] !== c) continue;
      count++;
      sum[0] += rgbs[i][0];
      sum[1] += rgbs[i][1];
      sum[2] += rgbs[i][2];
      mx += xs[i];
      my += ys[i];
      const d = dist2(labs[i], centres[c]);
      if (d < nearestD) nearestD = d;
    }
    if (count === 0) continue;
    mx /= count;
    my /= count;
    // Many pixels can be equally close to the average colour (a flat area, for
    // example). Of those, show the one nearest the middle of the area, so the
    // pin lands somewhere sensible instead of in a corner.
    let nearest = -1;
    let nearestSpatial = Infinity;
    for (let i = 0; i < n; i++) {
      if (assign[i] !== c) continue;
      if (dist2(labs[i], centres[c]) > nearestD + 4) continue;
      const sd = (xs[i] - mx) * (xs[i] - mx) + (ys[i] - my) * (ys[i] - my);
      if (sd < nearestSpatial) {
        nearestSpatial = sd;
        nearest = i;
      }
    }
    out.push({
      hex: rgbToHex([sum[0] / count, sum[1] / count, sum[2] / count]),
      coverage: count / n,
      x: xs[nearest],
      y: ys[nearest]
    });
  }
  return out.sort((a, b) => b.coverage - a.coverage);
}

/** Average colour of a small square around a point (x and y are 0 to 1). */
export function sampleAt(img: PixelImage, x: number, y: number, radius = 3): string {
  const cx = Math.round(x * (img.width - 1));
  const cy = Math.round(y * (img.height - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const px = Math.min(img.width - 1, Math.max(0, cx + dx));
      const py = Math.min(img.height - 1, Math.max(0, cy + dy));
      const i = (py * img.width + px) * 4;
      r += img.data[i];
      g += img.data[i + 1];
      b += img.data[i + 2];
      n++;
    }
  }
  return rgbToHex([r / n, g / n, b / n]);
}

/** Average colour of the middle of a picture, used to read a painted swatch. */
export function sampleCentre(img: PixelImage): string {
  const x0 = Math.floor(img.width * 0.35);
  const x1 = Math.ceil(img.width * 0.65);
  const y0 = Math.floor(img.height * 0.35);
  const y1 = Math.ceil(img.height * 0.65);
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * img.width + x) * 4;
      r += img.data[i];
      g += img.data[i + 1];
      b += img.data[i + 2];
      n++;
    }
  }
  return rgbToHex([r / n, g / n, b / n]);
}
