import type { PixelImage } from './palette';

export interface ImageTraits {
  /** Share of the picture that is almost flat colour, 0 to 1. */
  flat: number;
  /** Share with gentle gradients, 0 to 1. */
  soft: number;
  /** Share with strong edges, 0 to 1. */
  edges: number;
}

/** Measures how smooth or detailed a picture is, using edge strength on a small copy. */
export function measureTraits(img: PixelImage): ImageTraits {
  const maxSide = 200;
  const scale = Math.max(1, Math.floor(Math.max(img.width, img.height) / maxSide));
  const w = Math.floor(img.width / scale);
  const h = Math.floor(img.height / scale);
  if (w < 3 || h < 3) return { flat: 1, soft: 0, edges: 0 };
  const lum = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((y * scale) * img.width + x * scale) * 4;
      lum[y * w + x] = (0.2126 * img.data[i] + 0.7152 * img.data[i + 1] + 0.0722 * img.data[i + 2]) / 255;
    }
  }
  let flat = 0;
  let soft = 0;
  let edges = 0;
  let total = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = (dx: number, dy: number) => lum[(y + dy) * w + (x + dx)];
      const gx = -p(-1, -1) - 2 * p(-1, 0) - p(-1, 1) + p(1, -1) + 2 * p(1, 0) + p(1, 1);
      const gy = -p(-1, -1) - 2 * p(0, -1) - p(1, -1) + p(-1, 1) + 2 * p(0, 1) + p(1, 1);
      const mag = Math.hypot(gx, gy) / 4;
      total++;
      if (mag < 0.03) flat++;
      else if (mag < 0.2) soft++;
      else edges++;
    }
  }
  return { flat: flat / total, soft: soft / total, edges: edges / total };
}

/** Short phrases describing what the picture looks like. */
export function describeTraits(t: ImageTraits): string[] {
  const out: string[] = [];
  if (t.flat > 0.55) out.push('Large flat areas');
  if (t.soft > 0.3) out.push('Soft blends');
  if (t.edges > 0.04) out.push('Sharp edges');
  if (t.edges > 0.12) out.push('Lots of fine detail');
  if (t.edges <= 0.04 && t.soft <= 0.3 && t.flat <= 0.55) out.push('Mixed smooth and textured areas');
  if (t.edges <= 0.12) out.push('Little fine detail');
  return out;
}
