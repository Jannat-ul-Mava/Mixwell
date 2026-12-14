export interface Term {
  name: string;
  meaning: string;
  inApp: string;
  /** Pictures shown with the term. */
  pictures?: ('touch' | 'drop' | 'pea' | 'bean' | 'walnut' | 'ribbon' | 'brushload')[];
}

export const GLOSSARY: Term[] = [
  {
    name: 'A touch, dab, speck, pinhead',
    meaning:
      'A tiny amount picked up on the tip of a palette knife or brush. Used for strong pigments and for small corrections.',
    inApp: 'Anything smaller than about half a pea-sized squeeze is shown as "a touch".',
    pictures: ['touch']
  },
  {
    name: 'Pea-sized, bean-sized, walnut-sized',
    meaning: 'Everyday size comparisons for paint squeezed from a tube onto a palette.',
    inApp:
      'Starting sizes are pea 0.25 ml, bean 1 ml and walnut 3 ml. Calibration adjusts them to your hand.',
    pictures: ['pea', 'bean', 'walnut']
  },
  {
    name: 'Ribbon or bead',
    meaning:
      'A strip of paint squeezed straight from the tube, described by its length, such as a half-inch ribbon.',
    inApp: 'Used for large amounts. About 1 cm of ribbon is roughly 0.5 ml.',
    pictures: ['ribbon']
  },
  {
    name: 'Brushload',
    meaning:
      'The amount of paint or water a loaded brush naturally holds. Common in watercolour and wet-into-wet oil painting.',
    inApp: 'One brushload is about 0.5 ml. Used for watercolour water and pan paints.',
    pictures: ['brushload']
  },
  {
    name: 'Parts',
    meaning:
      'The standard way to write a recipe so it scales up or down. "3 parts yellow to 1 part blue" means three times as much yellow as blue, whatever you measure with.',
    inApp: 'Every recipe shows parts first, so the ratio stays right in a small or a large batch.'
  },
  {
    name: 'Percentages',
    meaning: 'Another way to write proportions, for example 80% white and 20% ochre.',
    inApp: 'Shown next to the parts for every paint in a recipe.'
  },
  {
    name: 'Drops',
    meaning:
      'Used for liquid paints, inks, fluid acrylics and mediums such as water or linseed oil.',
    inApp: 'One drop from a dropper is about 0.05 ml.',
    pictures: ['drop']
  },
  {
    name: 'Ground',
    meaning:
      'The colour of the surface you paint on, such as white gesso, a toned canvas or paper. It shows through thin or see-through paint.',
    inApp: 'Pick it on the Canvas screen and in the recipe to see how a mix will look on it.'
  },
  {
    name: 'Opaque and see-through (transparent)',
    meaning:
      'Opaque paint covers what is under it. See-through paint, like watercolour, lets the ground show through, so you lighten it with water instead of white.',
    inApp: 'Switch between them in the recipe. Watercolour recipes never use white paint.'
  },
  {
    name: 'ΔE (colour difference)',
    meaning:
      'A number for how far apart two colours look. Under 2 is hard to see, under 5 is close.',
    inApp: 'Shown as words: "Practically identical", "Very close", "Close, a little off".'
  }
];
