import type { ImageTraits } from './traits';

export type MediumId = 'acrylic' | 'oil' | 'gouache' | 'watercolour';

export interface MediumInfo {
  id: MediumId;
  name: string;
  mode: 'opaque' | 'watercolour';
  consistency: { area: string; how: string; tip: string }[];
  dry: { label: string; value: string }[];
  dryNote: string;
  plan: { what: string; wait: string }[];
}

export const MEDIUMS: Record<MediumId, MediumInfo> = {
  acrylic: {
    id: 'acrylic',
    name: 'Acrylic',
    mode: 'opaque',
    consistency: [
      { area: 'Large smooth areas', how: 'like single cream', tip: 'A little water or flow medium. Thin, even coats blend smoothly.' },
      { area: 'Solid coverage', how: 'like yoghurt', tip: 'Almost straight from the tube.' },
      { area: 'Fine detail', how: 'like double cream', tip: 'Slightly thinned, for control with a small brush.' },
      { area: 'Glazes', how: 'like milk', tip: 'Mix with glazing medium, not just water, so the film stays strong.' }
    ],
    dry: [
      { label: 'Touch-dry, thin coat', value: '10 to 20 minutes' },
      { label: 'Safe to paint over', value: '20 to 30 minutes' },
      { label: 'Thick areas', value: '1 hour or more' },
      { label: 'Fully cured', value: 'A few days' }
    ],
    dryNote: 'Acrylic often dries a little darker than it looks wet, so compare your test swatch once dry.',
    plan: [
      { what: 'First coat on large areas, thin', wait: '20 to 30 minutes' },
      { what: 'Second coat where coverage is patchy', wait: '20 to 30 minutes' },
      { what: 'Details and highlights', wait: '30 to 60 minutes if thick' }
    ]
  },
  oil: {
    id: 'oil',
    name: 'Oil',
    mode: 'opaque',
    consistency: [
      { area: 'First layer', how: 'thin, like ink', tip: 'Thin with solvent or a lean medium. Each layer should have more oil than the one under it.' },
      { area: 'Blending', how: 'buttery', tip: 'Work straight from the tube while the paint is still wet.' },
      { area: 'Fine detail', how: 'buttery', tip: 'Small brush, no extra solvent.' },
      { area: 'Glazes', how: 'like thin syrup', tip: 'Add a little linseed oil medium.' }
    ],
    dry: [
      { label: 'Touch-dry', value: '2 to 7 days or more' },
      { label: 'Safe to paint over', value: 'When touch-dry, or work wet-into-wet' },
      { label: 'Thick areas', value: 'A week or longer' },
      { label: 'Fully cured', value: 'Months' }
    ],
    dryNote: 'Drying time varies a lot by colour and thickness. Thin, lean layers dry faster than thick, oily ones.',
    plan: [
      { what: 'Thin underpainting', wait: '1 to 3 days until touch-dry' },
      { what: 'Main colours, thicker paint', wait: 'Several days, or keep working wet-into-wet' },
      { what: 'Details and highlights', wait: 'Weeks, and months before varnishing' }
    ]
  },
  gouache: {
    id: 'gouache',
    name: 'Gouache',
    mode: 'opaque',
    consistency: [
      { area: 'Large flat areas', how: 'like single cream', tip: 'Even coats; work quickly before it dries.' },
      { area: 'Solid coverage', how: 'like double cream', tip: 'Opaque, with very little water.' },
      { area: 'Fine detail', how: 'like double cream', tip: 'Light touches, so you do not lift the layer below.' },
      { area: 'Washes', how: 'like milk', tip: 'Thin it with water to use it like watercolour.' }
    ],
    dry: [
      { label: 'Touch-dry', value: '5 to 15 minutes' },
      { label: 'Safe to paint over', value: 'When fully dry' },
      { label: 'Thick areas', value: '20 to 30 minutes' },
      { label: 'Fully cured', value: 'Same day' }
    ],
    dryNote: 'Gouache can re-wet. Use a light hand over dry layers, or the paint below will lift.',
    plan: [
      { what: 'Large flat areas', wait: '5 to 10 minutes' },
      { what: 'Second layer for coverage', wait: '10 to 15 minutes' },
      { what: 'Details', wait: 'Until fully dry' }
    ]
  },
  watercolour: {
    id: 'watercolour',
    name: 'Watercolour',
    mode: 'watercolour',
    consistency: [
      { area: 'Soft skies and backgrounds', how: 'like tea', tip: 'Plenty of water on damp paper for a soft wash.' },
      { area: 'Flat washes', how: 'like milk', tip: 'A steady brush, tilt the board slightly.' },
      { area: 'Darks', how: 'like milk to cream', tip: 'Stronger mix. Wait until the paper has lost its shine.' },
      { area: 'Fine detail', how: 'like cream', tip: 'Use on dry paper for sharp edges.' }
    ],
    dry: [
      { label: 'Touch-dry', value: '5 to 20 minutes' },
      { label: 'Safe to paint over', value: 'When the sheet is dry' },
      { label: 'Wet-into-wet window', value: 'While the paper still shines' },
      { label: 'Fully cured', value: 'Same day' }
    ],
    dryNote: 'Watercolour dries lighter than it looks wet, so mix slightly stronger than the target.',
    plan: [
      { what: 'Light washes first, keep highlights as bare paper', wait: 'Until the shine is gone, a few minutes' },
      { what: 'Mid tones', wait: '10 to 20 minutes, until dry' },
      { what: 'Darks and details', wait: 'Until fully dry' }
    ]
  }
};

export interface MediumFit {
  id: MediumId;
  tag: 'Best fit' | 'Good' | 'Tricky';
  score: number;
  why: string;
}

/**
 * Rules-based advice from what the picture looks like. It is a starting point;
 * the optional AI step can explain it in more detail.
 */
export function recommendMediums(t: ImageTraits, hasLightHighlights: boolean): MediumFit[] {
  const detail = t.edges;
  const smooth = t.soft;
  const flat = t.flat;

  const acrylic = 6 + (detail > 0.04 ? 2 : 0) + (flat > 0.5 ? 2 : 0) + (detail > 0.12 ? 1 : 0);
  const oil = 5 + (smooth > 0.3 ? 3 : 0) - (detail > 0.12 ? 1 : 0);
  const gouache = 5 + (flat > 0.5 ? 3 : 0) - (smooth > 0.3 ? 1 : 0);
  const watercolour = 4 + (smooth > 0.3 ? 2 : 0) - (detail > 0.12 ? 2 : 0) - (hasLightHighlights ? 0 : 1) - (flat > 0.6 ? 1 : 0);

  const why: Record<MediumId, string> = {
    acrylic:
      detail > 0.04
        ? 'Dries fast, so sharp edges stay clean and large areas can be recoated quickly.'
        : 'Dries fast and covers well, so it is forgiving and easy to correct.',
    oil:
      smooth > 0.3
        ? 'Blends soft transitions beautifully, but it dries slowly, so sharp edges can smudge unless you wait.'
        : 'Rich and blendable, but slow to dry, so plan for waiting between layers.',
    gouache:
      flat > 0.5
        ? 'Matte, flat colour suits the large even areas. Blending is limited and thick layers can crack.'
        : 'Matte and opaque with quick drying. Blending is limited.',
    watercolour: hasLightHighlights
      ? 'It is see-through, so keep the lightest areas as bare paper. Dark areas are hard to correct.'
      : 'It is see-through, so dark and solid areas are hard to get and hard to correct.'
  };

  const list: MediumFit[] = (
    [
      ['acrylic', acrylic],
      ['oil', oil],
      ['gouache', gouache],
      ['watercolour', watercolour]
    ] as [MediumId, number][]
  )
    .sort((a, b) => b[1] - a[1])
    .map(([id, score], i) => ({
      id,
      score,
      why: why[id],
      tag: i === 0 ? 'Best fit' : i === 3 && id === 'watercolour' ? 'Tricky' : 'Good'
    }));
  return list;
}
