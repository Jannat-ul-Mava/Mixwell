import { colourName } from './color';

export interface GroundColour {
  name: string;
  hex: string;
}

/** Common canvas and paper colours to choose from. Any other colour can be picked too. */
export const GROUND_COLOURS: GroundColour[] = [
  { name: 'White gesso', hex: '#FFFFFF' },
  { name: 'Warm white', hex: '#F6F0E4' },
  { name: 'Cream', hex: '#EFE2C4' },
  { name: 'Light grey', hex: '#D6D4CF' },
  { name: 'Warm grey', hex: '#B9B4AA' },
  { name: 'Mid grey', hex: '#8C8C8C' },
  { name: 'Charcoal', hex: '#3A3A3C' },
  { name: 'Black', hex: '#1A1A1A' },
  { name: 'Yellow ochre', hex: '#D9B26F' },
  { name: 'Mustard', hex: '#D4A82F' },
  { name: 'Terracotta', hex: '#C0643C' },
  { name: 'Venetian red', hex: '#9E3B2E' },
  { name: 'Dusty pink', hex: '#D9A5A0' },
  { name: 'Raw umber', hex: '#8A6A4B' },
  { name: 'Burnt umber', hex: '#5A3A28' },
  { name: 'Sage green', hex: '#A3B18A' },
  { name: 'Deep green', hex: '#2F5D3A' },
  { name: 'Sky blue', hex: '#9DC3E6' },
  { name: 'Denim blue', hex: '#4A6FA5' },
  { name: 'Navy', hex: '#1F2A4D' },
  { name: 'Lavender', hex: '#B8A9D9' }
];

export function groundName(hex: string): string {
  const h = hex.toUpperCase();
  const hit = GROUND_COLOURS.find((g) => g.hex === h);
  return hit ? hit.name : `Custom (${colourName(h).toLowerCase()})`;
}
