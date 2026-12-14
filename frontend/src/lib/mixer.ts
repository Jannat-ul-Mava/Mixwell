import * as spectralNs from 'spectral.js';
import { deltaE2000, hexToLab, type Lab } from './color';

// spectral.js is a UMD bundle, so depending on the tool the exports sit on the
// namespace itself or on its default export.
type SpectralApi = typeof import('spectral.js');
const spectral: SpectralApi =
  (spectralNs as unknown as SpectralApi).mix !== undefined
    ? (spectralNs as unknown as SpectralApi)
    : (spectralNs as unknown as { default: SpectralApi }).default;

export type PaintForm = 'tube' | 'fluid' | 'pan' | 'ink';
export type PaintRole = 'white' | 'black' | 'colour';
export type PaintMode = 'opaque' | 'watercolour';

export interface Paint {
  id: string;
  name: string;
  /** Colour taken from the tube label. Approximate. */
  hex: string;
  /** Colour sampled from a real painted swatch. Preferred when present. */
  sampledHex?: string;
  form: PaintForm;
  role: PaintRole;
  /** The name could not be read confidently from the kit photo. */
  needsCheck?: boolean;
}

export const paintHex = (p: Paint): string => p.sampledHex ?? p.hex;

export interface RecipePart {
  paint: Paint;
  parts: number;
}

export interface Recipe {
  parts: RecipePart[];
  /** Parts of clean water (watercolour only). */
  waterParts: number;
  /** The colour of the pigments mixed together, before water. */
  mixHex: string;
  /** What the mix looks like on the chosen canvas colour. */
  appearsAs: string;
  /** Colour difference to the target (CIEDE2000). Under 2 is hard to see. */
  deltaE: number;
}

const colourCache = new Map<string, InstanceType<SpectralApi['Color']>>();
function col(hex: string) {
  let c = colourCache.get(hex);
  if (!c) {
    c = new spectral.Color(hex);
    colourCache.set(hex, c);
  }
  return c;
}

/** Mixes colours the way pigments mix (Kubelka-Munk), not the way light mixes. */
export function mixHexes(entries: { hex: string; weight: number }[]): string {
  if (entries.length === 1) return entries[0].hex.toUpperCase();
  return spectral
    .mix(...entries.map((e) => [col(e.hex), e.weight] as [InstanceType<SpectralApi['Color']>, number]))
    .toString()
    .toUpperCase();
}

/**
 * How a mix looks once painted on a canvas colour. Opaque paint covers the
 * ground almost completely. Watercolour is see-through, so the more water it
 * has, the more of the ground shows. This is a simple model, not a physical one.
 */
export function appearance(
  mixHex: string,
  groundHex: string,
  mode: PaintMode,
  pigmentParts: number,
  waterParts: number
): string {
  if (mode === 'opaque') {
    return mixHexes([
      { hex: groundHex, weight: 0.03 },
      { hex: mixHex, weight: 0.97 }
    ]);
  }
  const a = pigmentParts / (pigmentParts + waterParts);
  if (a >= 0.999) return mixHex;
  return mixHexes([
    { hex: groundHex, weight: 1 - a },
    { hex: mixHex, weight: a }
  ]);
}

const PAIR_WEIGHTS = [0.5, 1, 2, 3, 4, 6, 8, 12];
const THIRD_WEIGHTS = [0.5, 1, 2, 3];
const FOURTH_WEIGHTS = [0.5, 1];
const WATER_PARTS = [0, 1, 2, 3, 4, 6, 8, 12, 16];
const EXTRA_PAINT_PENALTY = 0.4;

interface Candidate {
  ids: number[];
  weights: number[];
  waterParts: number;
  mixHex: string;
  appearsAs: string;
  deltaE: number;
  score: number;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Turns weights like [2, 6, 1] into the smallest tidy parts, like [2, 6, 1]. */
function tidy(weights: number[], water: number): { weights: number[]; water: number } {
  const ints = [...weights, water].map((v) => Math.round(v * 2));
  const g = ints.reduce((a, b) => gcd(a, b), 0) || 1;
  const out = ints.map((v) => v / g / 2);
  return { weights: out.slice(0, weights.length), water: out[out.length - 1] };
}

export function solveRecipes(opts: {
  targetHex: string;
  paints: Paint[];
  mode: PaintMode;
  groundHex: string;
  /** How many alternative recipes to return. */
  count?: number;
}): Recipe[] {
  const { targetHex, mode, groundHex } = opts;
  const count = opts.count ?? 3;
  const paints = opts.paints.filter((p) => mode === 'opaque' || p.role !== 'white');
  if (paints.length === 0) return [];
  const targetLab: Lab = hexToLab(targetHex);
  const waterOptions = mode === 'watercolour' ? WATER_PARTS : [0];

  const evaluate = (ids: number[], weights: number[]): Candidate => {
    const mixHex = mixHexes(ids.map((id, i) => ({ hex: paintHex(paints[id]), weight: weights[i] })));
    const pigmentParts = weights.reduce((a, b) => a + b, 0);
    let best: Candidate | null = null;
    for (const w of waterOptions) {
      const appearsAs = appearance(mixHex, groundHex, mode, pigmentParts, w);
      const dE = deltaE2000(hexToLab(appearsAs), targetLab);
      const score = dE + EXTRA_PAINT_PENALTY * Math.max(0, ids.length - 2);
      if (!best || score < best.score) {
        best = { ids, weights, waterParts: w, mixHex, appearsAs, deltaE: dE, score };
      }
    }
    return best as Candidate;
  };

  const all: Candidate[] = [];

  // One paint on its own.
  for (let i = 0; i < paints.length; i++) all.push(evaluate([i], [1]));

  // Two paints.
  const pairs: Candidate[] = [];
  for (let i = 0; i < paints.length; i++) {
    for (let j = i + 1; j < paints.length; j++) {
      const seen = new Set<string>();
      for (const a of PAIR_WEIGHTS) {
        for (const b of PAIR_WEIGHTS) {
          const g = gcd(Math.round(a * 2), Math.round(b * 2));
          const key = `${Math.round(a * 2) / g}:${Math.round(b * 2) / g}`;
          if (seen.has(key)) continue;
          seen.add(key);
          pairs.push(evaluate([i, j], [a, b]));
        }
      }
    }
  }
  all.push(...pairs);

  // Three paints: add a third to the best pairs.
  if ((opts.count ?? 3) > 0 && paints.length >= 3) {
    const topPairs = [...pairs].sort((x, y) => x.score - y.score).slice(0, 10);
    const triples: Candidate[] = [];
    for (const base of topPairs) {
      for (let k = 0; k < paints.length; k++) {
        if (base.ids.includes(k)) continue;
        for (const w of THIRD_WEIGHTS) {
          triples.push(evaluate([...base.ids, k], [...base.weights, w]));
        }
      }
    }
    all.push(...triples);

    // Four paints: add a small amount of a fourth to the best triples.
    if (paints.length >= 4) {
      const topTriples = [...triples].sort((x, y) => x.score - y.score).slice(0, 5);
      for (const base of topTriples) {
        for (let k = 0; k < paints.length; k++) {
          if (base.ids.includes(k)) continue;
          for (const w of FOURTH_WEIGHTS) {
            all.push(evaluate([...base.ids, k], [...base.weights, w]));
          }
        }
      }
    }
  }

  all.sort((x, y) => x.score - y.score);

  // Offer different paint combinations, not the same one with a nudged ratio.
  const chosen: Candidate[] = [];
  const usedSets = new Set<string>();
  for (const c of all) {
    const key = [...c.ids].sort((a, b) => a - b).join(',');
    if (usedSets.has(key)) continue;
    usedSets.add(key);
    chosen.push(c);
    if (chosen.length >= count) break;
  }

  return chosen.map((c) => {
    const t = tidy(c.weights, c.waterParts);
    const order = c.ids.map((id, i) => ({ id, w: t.weights[i] })).sort((a, b) => b.w - a.w);
    return {
      parts: order.map((o) => ({ paint: paints[o.id], parts: o.w })),
      waterParts: t.water,
      mixHex: c.mixHex,
      appearsAs: c.appearsAs,
      deltaE: c.deltaE
    };
  });
}

export function matchLabel(deltaE: number): string {
  if (deltaE < 2) return 'Practically identical';
  if (deltaE < 5) return 'Very close';
  if (deltaE < 10) return 'Close, a little off';
  return 'Noticeably different';
}
