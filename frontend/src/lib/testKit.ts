import type { Paint } from './mixer';

/**
 * Example 12-tube acrylic set, used by the unit tests only. The app itself starts with no paints. Colours are approximate, read from
 * the tube labels. Names marked needsCheck were hard to read in the photo.
 */
export const TEST_KIT: Paint[] = [
  { id: 'titanium-white', name: 'Titanium White', hex: '#F2F2EE', form: 'tube', role: 'white' },
  { id: 'primary-yellow', name: 'Primary Yellow', hex: '#F5D000', form: 'tube', role: 'colour' },
  { id: 'cadmium-yellow', name: 'Cadmium Yellow', hex: '#F6A800', form: 'tube', role: 'colour', needsCheck: true },
  { id: 'cadmium-orange', name: 'Cadmium Orange', hex: '#F26A1B', form: 'tube', role: 'colour', needsCheck: true },
  { id: 'cadmium-red', name: 'Cadmium Red', hex: '#D3202A', form: 'tube', role: 'colour' },
  { id: 'magenta-ii', name: 'Magenta II', hex: '#C2308A', form: 'tube', role: 'colour' },
  { id: 'violet', name: 'Violet', hex: '#5B2A9E', form: 'tube', role: 'colour' },
  { id: 'yellow-green', name: 'Yellow Green', hex: '#6CC32A', form: 'tube', role: 'colour', needsCheck: true },
  { id: 'cadmium-green', name: 'Cadmium Green', hex: '#1FA64A', form: 'tube', role: 'colour', needsCheck: true },
  { id: 'viridian', name: 'Viridian', hex: '#0B8A5B', form: 'tube', role: 'colour' },
  { id: 'primary-cyan', name: 'Primary Cyan', hex: '#1470C8', form: 'tube', role: 'colour' },
  { id: 'mars-black', name: 'Mars Black', hex: '#1A1A1A', form: 'tube', role: 'black' }
];
