import type { PaintRole } from './mixer';

export interface KnownPaint {
  name: string;
  /** Approximate colour. A photo of a painted swatch is always more accurate. */
  hex: string;
  role: PaintRole;
}

/** Common artist paints, so typing a name fills in a good starting colour. */
export const PAINT_LIST: KnownPaint[] = [
  { name: 'Titanium White', hex: '#F2F2EE', role: 'white' },
  { name: 'Zinc White', hex: '#F4F4F0', role: 'white' },
  { name: 'Mixing White', hex: '#F2F2EE', role: 'white' },
  { name: 'Ivory Black', hex: '#1F1D1B', role: 'black' },
  { name: 'Mars Black', hex: '#1A1A1A', role: 'black' },
  { name: 'Lamp Black', hex: '#1B1B1D', role: 'black' },
  { name: 'Carbon Black', hex: '#161616', role: 'black' },
  { name: "Payne's Grey", hex: '#40464F', role: 'colour' },
  { name: 'Primary Yellow', hex: '#F5D000', role: 'colour' },
  { name: 'Lemon Yellow', hex: '#F3E02B', role: 'colour' },
  { name: 'Cadmium Yellow', hex: '#F6A800', role: 'colour' },
  { name: 'Cadmium Yellow Light', hex: '#F7D117', role: 'colour' },
  { name: 'Cadmium Yellow Medium', hex: '#F6B200', role: 'colour' },
  { name: 'Hansa Yellow', hex: '#F5D400', role: 'colour' },
  { name: 'Yellow Ochre', hex: '#C8963E', role: 'colour' },
  { name: 'Naples Yellow', hex: '#EBCB7B', role: 'colour' },
  { name: 'Raw Sienna', hex: '#B5772F', role: 'colour' },
  { name: 'Burnt Sienna', hex: '#8A3B1E', role: 'colour' },
  { name: 'Raw Umber', hex: '#6B5130', role: 'colour' },
  { name: 'Burnt Umber', hex: '#4A2D1B', role: 'colour' },
  { name: 'Cadmium Orange', hex: '#F26A1B', role: 'colour' },
  { name: 'Orange', hex: '#F47B20', role: 'colour' },
  { name: 'Cadmium Red', hex: '#D3202A', role: 'colour' },
  { name: 'Cadmium Red Light', hex: '#E03A1E', role: 'colour' },
  { name: 'Cadmium Red Deep', hex: '#A8161F', role: 'colour' },
  { name: 'Naphthol Red', hex: '#C8202D', role: 'colour' },
  { name: 'Alizarin Crimson', hex: '#8B1A2B', role: 'colour' },
  { name: 'Crimson', hex: '#A3162B', role: 'colour' },
  { name: 'Vermilion', hex: '#E2442B', role: 'colour' },
  { name: 'Magenta', hex: '#C2308A', role: 'colour' },
  { name: 'Magenta II', hex: '#C2308A', role: 'colour' },
  { name: 'Quinacridone Magenta', hex: '#A8216B', role: 'colour' },
  { name: 'Quinacridone Rose', hex: '#D13A6E', role: 'colour' },
  { name: 'Permanent Rose', hex: '#D8456F', role: 'colour' },
  { name: 'Pink', hex: '#E9799C', role: 'colour' },
  { name: 'Dioxazine Purple', hex: '#3B1F6B', role: 'colour' },
  { name: 'Violet', hex: '#5B2A9E', role: 'colour' },
  { name: 'Purple', hex: '#6A2C91', role: 'colour' },
  { name: 'Ultramarine Blue', hex: '#27308F', role: 'colour' },
  { name: 'French Ultramarine', hex: '#27308F', role: 'colour' },
  { name: 'Cobalt Blue', hex: '#1F5FB4', role: 'colour' },
  { name: 'Cerulean Blue', hex: '#2A87C8', role: 'colour' },
  { name: 'Phthalo Blue', hex: '#0B2C6B', role: 'colour' },
  { name: 'Primary Blue', hex: '#1470C8', role: 'colour' },
  { name: 'Primary Cyan', hex: '#1470C8', role: 'colour' },
  { name: 'Cyan', hex: '#0E9AD8', role: 'colour' },
  { name: 'Prussian Blue', hex: '#12304F', role: 'colour' },
  { name: 'Turquoise', hex: '#1AA6A6', role: 'colour' },
  { name: 'Phthalo Green', hex: '#0B6B4F', role: 'colour' },
  { name: 'Viridian', hex: '#0B8A5B', role: 'colour' },
  { name: 'Viridian Green', hex: '#0B8A5B', role: 'colour' },
  { name: 'Cadmium Green', hex: '#1FA64A', role: 'colour' },
  { name: 'Sap Green', hex: '#4B7A2A', role: 'colour' },
  { name: "Hooker's Green", hex: '#2F5D3A', role: 'colour' },
  { name: 'Yellow Green', hex: '#6CC32A', role: 'colour' },
  { name: 'Light Green', hex: '#6CC32A', role: 'colour' },
  { name: 'Olive Green', hex: '#6B6B2C', role: 'colour' },
  { name: 'Emerald Green', hex: '#0F9D6B', role: 'colour' }
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Exact match on the name, ignoring case and punctuation. */
export function findPaint(name: string): KnownPaint | undefined {
  const n = norm(name);
  return n ? PAINT_LIST.find((p) => norm(p.name) === n) : undefined;
}

export function guessRole(name: string): PaintRole {
  const n = name.toLowerCase();
  if (n.includes('white')) return 'white';
  if (n.includes('black')) return 'black';
  return 'colour';
}
