import type { PaintForm } from './mixer';

export interface Units {
  /** Volume of one pea-sized squeeze, in ml. */
  peaMl: number;
}

export const DEFAULT_PEA_ML = 0.25;
export const DROP_ML = 0.05;
export const BRUSHLOAD_ML = 0.5;

/** How much paint covers 10 x 10 cm in one normal coat. */
export const ML_PER_100CM2_NORMAL = 0.75;

export const beanMl = (u: Units) => u.peaMl * 4;
export const walnutMl = (u: Units) => u.peaMl * 12;
/** Paint in 1 cm of ribbon squeezed from a tube. */
export const ribbonMlPerCm = (u: Units) => 0.5 * (u.peaMl / DEFAULT_PEA_ML);

/** A calibration run: the user used this many pea-sized squeezes for a 10 x 10 cm square. */
export function unitsFromCalibration(peasUsed: number): Units {
  return { peaMl: ML_PER_100CM2_NORMAL / Math.max(1, peasUsed) };
}

export type AmountKind = PaintForm | 'water';

/**
 * Turns a volume into the words a painter would use on the palette:
 * "a touch", "2 × pea-sized", "12 cm ribbon", "8 drops", "3 × brushload".
 */
export function describeAmount(ml: number, kind: AmountKind, units: Units): string {
  if (kind === 'water') {
    if (ml < 0.25) return `${Math.max(1, Math.round(ml / DROP_ML))} drops`;
    return `${Math.max(1, Math.round(ml / BRUSHLOAD_ML))} × brushload`;
  }
  if (kind === 'fluid' || kind === 'ink') {
    if (ml > 3) return `${(Math.round(ml * 10) / 10).toFixed(1)} ml`;
    return `${Math.max(1, Math.round(ml / DROP_ML))} drops`;
  }
  if (kind === 'pan') {
    if (ml < 0.15) return 'a touch';
    return `${Math.max(1, Math.round(ml / BRUSHLOAD_ML))} × brushload`;
  }
  const pea = units.peaMl;
  const bean = beanMl(units);
  const walnut = walnutMl(units);
  if (ml < pea * 0.6) return 'a touch';
  if (ml < pea * 3) return `${Math.max(1, Math.round(ml / pea))} × pea-sized`;
  if (ml < bean * 5.5) return `${Math.max(1, Math.round(ml / bean))} × bean-sized`;
  if (ml < walnut * 3.5) return `${Math.max(1, Math.round(ml / walnut))} × walnut-sized`;
  return `${Math.round(ml / ribbonMlPerCm(units))} cm ribbon`;
}

export function formatMl(ml: number): string {
  if (ml >= 10) return (Math.round(ml * 10) / 10).toFixed(1);
  return (Math.round(ml * 100) / 100).toFixed(2);
}

export type CanvasShape = 'rectangle' | 'square' | 'circle' | 'oval' | 'triangle';

export const SHAPES: { id: CanvasShape; label: string; first: string; second: string | null }[] = [
  { id: 'rectangle', label: 'Rectangle', first: 'Width', second: 'Height' },
  { id: 'square', label: 'Square', first: 'Side', second: null },
  { id: 'circle', label: 'Circle', first: 'Diameter', second: null },
  { id: 'oval', label: 'Oval', first: 'Width', second: 'Height' },
  { id: 'triangle', label: 'Triangle', first: 'Base', second: 'Height' }
];

/** Painted area in cm². A circle uses only the first size (its diameter), a square its side. */
export function canvasAreaCm2(shape: CanvasShape, first: number, second: number): number {
  switch (shape) {
    case 'square':
      return first * first;
    case 'circle':
      return Math.PI * (first / 2) * (first / 2);
    case 'oval':
      return Math.PI * (first / 2) * (second / 2);
    case 'triangle':
      return 0.5 * first * second;
    default:
      return first * second;
  }
}

export function canvasSizeValid(shape: CanvasShape, first: number, second: number): boolean {
  const ok = (v: number) => Number.isFinite(v) && v >= 5 && v <= 400;
  const needsSecond = SHAPES.find((s) => s.id === shape)?.second !== null;
  return ok(first) && (!needsSecond || ok(second));
}

export const THICKNESS_FACTOR = [0.4, 0.75, 2.0] as const;

export function totalPaintMl(opts: {
  shape?: CanvasShape;
  widthCm: number;
  heightCm: number;
  coats: number;
  thickness: 0 | 1 | 2;
  sparePercent: number;
}): number {
  const area = canvasAreaCm2(opts.shape ?? 'rectangle', opts.widthCm, opts.heightCm);
  return (
    (area / 100) *
    THICKNESS_FACTOR[opts.thickness] *
    opts.coats *
    (1 + opts.sparePercent / 100)
  );
}

export type AmountPictureKind = 'touch' | 'drop' | 'pea' | 'bean' | 'walnut' | 'ribbon' | 'brushload';

/** The picture that goes with the words describeAmount gives for the same amount. */
export function amountPictureKind(ml: number, kind: AmountKind, units: Units): AmountPictureKind {
  if (kind === 'water') return ml < 0.25 ? 'drop' : 'brushload';
  if (kind === 'fluid' || kind === 'ink') return ml > 3 ? 'ribbon' : 'drop';
  if (kind === 'pan') return ml < 0.15 ? 'touch' : 'brushload';
  if (ml < units.peaMl * 0.6) return 'touch';
  if (ml < units.peaMl * 3) return 'pea';
  if (ml < beanMl(units) * 5.5) return 'bean';
  if (ml < walnutMl(units) * 3.5) return 'walnut';
  return 'ribbon';
}
