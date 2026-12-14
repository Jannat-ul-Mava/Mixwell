import { hexToLab, hexToRgb } from './color';
import { mixHexes } from './mixer';

/**
 * The traditional painter's wheel (red, yellow, blue), not the screen wheel (red, green, blue).
 * On this wheel the opposite of red is green, of blue is orange, and of yellow is violet.
 * Steps go clockwise from the top, 30 degrees each.
 */
export interface WheelColour {
  name: string;
  hex: string;
  kind: 'primary' | 'secondary' | 'tertiary';
  temperature: 'warm' | 'cool';
}

export const WHEEL: WheelColour[] = [
  { name: 'Yellow', hex: '#FBE000', kind: 'primary', temperature: 'warm' },
  { name: 'Yellow-orange', hex: '#FDB515', kind: 'tertiary', temperature: 'warm' },
  { name: 'Orange', hex: '#F7801C', kind: 'secondary', temperature: 'warm' },
  { name: 'Red-orange', hex: '#EE4B22', kind: 'tertiary', temperature: 'warm' },
  { name: 'Red', hex: '#D6232B', kind: 'primary', temperature: 'warm' },
  { name: 'Red-violet', hex: '#A8247C', kind: 'tertiary', temperature: 'warm' },
  { name: 'Violet', hex: '#6B2C91', kind: 'secondary', temperature: 'cool' },
  { name: 'Blue-violet', hex: '#3E3E9B', kind: 'tertiary', temperature: 'cool' },
  { name: 'Blue', hex: '#1D5FB5', kind: 'primary', temperature: 'cool' },
  { name: 'Blue-green', hex: '#0F9AA0', kind: 'tertiary', temperature: 'cool' },
  { name: 'Green', hex: '#2FA34A', kind: 'secondary', temperature: 'cool' },
  { name: 'Yellow-green', hex: '#9CCB2C', kind: 'tertiary', temperature: 'cool' }
];

export const WHITE = '#F2F2EE';
export const BLACK = '#1A1A1A';
export const GREY = '#808080';

const wrap = (i: number) => ((i % 12) + 12) % 12;

export type HarmonyId =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'split'
  | 'triadic'
  | 'tetradic';

export interface Harmony {
  id: HarmonyId;
  name: string;
  /** Steps around the wheel from the base colour. Monochromatic stays on one hue. */
  steps: number[];
  summary: string;
  tip: string;
}

export const HARMONIES: Harmony[] = [
  {
    id: 'monochromatic',
    name: 'One colour, light to dark',
    steps: [0],
    summary: 'One hue in lighter and darker versions.',
    tip: 'Calm and easy to get right. Good for moody, misty or quiet pictures. Vary the light and dark to keep it from looking flat.'
  },
  {
    id: 'analogous',
    name: 'Neighbours',
    steps: [-1, 0, 1],
    summary: 'Three colours side by side on the wheel.',
    tip: 'Natural and relaxing, like a sunset. Let one colour lead and use the other two as support.'
  },
  {
    id: 'complementary',
    name: 'Opposites',
    steps: [0, 6],
    summary: 'Two colours directly across the wheel.',
    tip: 'Strongest contrast. Each makes the other look brighter, so use it where you want the eye to land. Mixed together they make greys and browns, which is handy for toning a colour down.'
  },
  {
    id: 'split',
    name: 'Opposite, softer',
    steps: [0, 5, 7],
    summary: 'One colour plus the two beside its opposite.',
    tip: 'Strong contrast without the harshness of true opposites. A good choice if you are unsure.'
  },
  {
    id: 'triadic',
    name: 'Three evenly spaced',
    steps: [0, 4, 8],
    summary: 'Three colours the same distance apart.',
    tip: 'Lively and balanced. Let one colour lead and keep the other two smaller, or it can look busy.'
  },
  {
    id: 'tetradic',
    name: 'Two pairs of opposites',
    steps: [0, 2, 6, 8],
    summary: 'Four colours: two opposite pairs.',
    tip: 'Rich and varied, but harder to balance. Make one colour clearly the boss and keep a mix of warm and cool.'
  }
];

export interface HarmonyColour {
  name: string;
  hex: string;
  /** Position on the wheel, 0 to 11. */
  index: number;
}

/** The colours of a harmony around a base colour. Monochromatic gives lighter and darker versions of the base. */
export function harmonyColours(h: Harmony, base: number): HarmonyColour[] {
  if (h.id === 'monochromatic') {
    const b = WHEEL[wrap(base)];
    return [
      { name: `${b.name}, dark`, hex: mixHexes([{ hex: b.hex, weight: 0.7 }, { hex: BLACK, weight: 0.3 }]), index: wrap(base) },
      { name: b.name, hex: b.hex, index: wrap(base) },
      { name: `${b.name}, light`, hex: mixHexes([{ hex: b.hex, weight: 0.6 }, { hex: WHITE, weight: 0.4 }]), index: wrap(base) },
      { name: `${b.name}, very light`, hex: mixHexes([{ hex: b.hex, weight: 0.3 }, { hex: WHITE, weight: 0.7 }]), index: wrap(base) }
    ];
  }
  return h.steps.map((s) => {
    const i = wrap(base + s);
    return { name: WHEEL[i].name, hex: WHEEL[i].hex, index: i };
  });
}

export interface Variation {
  label: string;
  hex: string;
}

/** Tints (add white), shades (add black) and tones (add grey) of one colour, mixed the way paint mixes. */
export function variations(hex: string) {
  const amounts = [0.15, 0.3, 0.45, 0.6];
  const make = (other: string) =>
    amounts.map((a) => ({
      label: `${Math.round(a * 100)}%`,
      hex: mixHexes([{ hex, weight: 1 - a }, { hex: other, weight: a }])
    }));
  return { tints: make(WHITE), shades: make(BLACK), tones: make(GREY) };
}

/** The wheel position closest in hue to any colour, or null for greys that have no clear hue. */
export function nearestWheelIndex(hex: string): number | null {
  const [, a, b] = hexToLab(hex);
  if (Math.hypot(a, b) < 9) return null;
  const hue = (Math.atan2(b, a) * 180) / Math.PI;
  let best = 0;
  let bestDiff = Infinity;
  WHEEL.forEach((w, i) => {
    const [, wa, wb] = hexToLab(w.hex);
    const wh = (Math.atan2(wb, wa) * 180) / Math.PI;
    let d = Math.abs(hue - wh) % 360;
    if (d > 180) d = 360 - d;
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  });
  return best;
}

/** How much a colour is seen against the ground: 0 (same) to 100 (black on white). Used for the "squint" tip. */
export function lightness(hex: string): number {
  const rgb = hexToRgb(hex);
  return Math.round(((0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255) * 100);
}
