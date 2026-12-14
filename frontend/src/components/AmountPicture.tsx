import { beanMl, walnutMl, formatMl, BRUSHLOAD_ML, DROP_ML, ribbonMlPerCm, type Units } from '../lib/units';

export type AmountKind = 'touch' | 'drop' | 'pea' | 'bean' | 'walnut' | 'ribbon' | 'brushload';

/**
 * Pictures of paint amounts. All of them are drawn at the same scale (30 px = 1 cm, shown by the
 * ruler under each one), so they can be compared with each other. They are not life-size on
 * your screen, because every screen is a different size.
 */
const PX_PER_CM = 30;
const PAINT = '#C8453B';
const PAINT_DARK = '#9E2F27';

function Shine({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity="0.4" />;
}

function Shape({ kind }: { kind: AmountKind }) {
  // Every shape sits on the line y = 52, the top of the ruler.
  switch (kind) {
    case 'touch':
      return (
        <g>
          <circle cx="44" cy="46" r="3.2" fill={PAINT} />
          <circle cx="60" cy="48.5" r="2.2" fill={PAINT} />
          <circle cx="73" cy="45" r="1.6" fill={PAINT} />
          <Shine cx={43} cy={45} rx={1} ry={0.8} />
        </g>
      );
    case 'drop':
      // About 5 mm across
      return (
        <g>
          <path d="M60 33 C 54 42, 52 46, 52 48 a8 8 0 0 0 16 0 C 68 46, 66 42, 60 33 Z" fill={PAINT} />
          <Shine cx={57} cy={47} rx={1.8} ry={3} />
        </g>
      );
    case 'pea':
      // About 8 mm across
      return (
        <g>
          <ellipse cx="60" cy="52" rx="13" ry="3" fill={PAINT_DARK} opacity="0.35" />
          <path d="M47 51 C 47 36, 73 36, 73 51 C 73 55, 47 55, 47 51 Z" fill={PAINT} />
          <Shine cx={55} cy={42.5} rx={4} ry={2.2} />
        </g>
      );
    case 'bean':
      // About 16 mm long
      return (
        <g>
          <ellipse cx="60" cy="52" rx="27" ry="3.5" fill={PAINT_DARK} opacity="0.35" />
          <path d="M34 50 C 32 32, 66 28, 84 38 C 90 43, 88 54, 76 54 L 42 54 C 36 54, 34 52, 34 50 Z" fill={PAINT} />
          <Shine cx={55} cy={37} rx={9} ry={3} />
        </g>
      );
    case 'walnut':
      // About 26 mm across
      return (
        <g>
          <ellipse cx="60" cy="52" rx="42" ry="4" fill={PAINT_DARK} opacity="0.35" />
          <path d="M20 50 C 12 24, 50 8, 80 14 C 108 20, 110 48, 98 53 L 28 54 C 22 54, 21 52, 20 50 Z" fill={PAINT} />
          <Shine cx={50} cy={25} rx={15} ry={5} />
        </g>
      );
    case 'ribbon':
      // A strip squeezed from a tube, about 3 cm long and 5 mm thick
      return (
        <g>
          <path d="M16 44 C 30 30, 46 56, 62 42 S 92 32, 104 42" fill="none" stroke={PAINT_DARK} strokeWidth="13" strokeLinecap="round" opacity="0.3" transform="translate(0 3)" />
          <path d="M16 44 C 30 30, 46 56, 62 42 S 92 32, 104 42" fill="none" stroke={PAINT} strokeWidth="13" strokeLinecap="round" />
          <path d="M20 41 C 32 31, 44 50, 60 39" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.4" />
        </g>
      );
    case 'brushload':
      // A round brush with paint on its head
      return (
        <g>
          <path d="M104 6 L 70 30" stroke="#8a6b4a" strokeWidth="6" strokeLinecap="round" />
          <path d="M72 29 L 66 33" stroke="#b8bcc2" strokeWidth="7" strokeLinecap="round" />
          <path d="M64 33 C 56 38, 46 44, 38 50 C 44 52, 56 50, 66 40 Z" fill={PAINT} />
          <ellipse cx="62" cy="52" rx="16" ry="2.5" fill={PAINT_DARK} opacity="0.3" />
          <Shine cx={55} cy={41} rx={5} ry={1.2} />
        </g>
      );
  }
}

/** One picture with a 1 cm ruler under it so the size can be read off. */
export function AmountPicture({ kind, size = 'normal' }: { kind: AmountKind; size?: 'normal' | 'small' }) {
  const ticks = [0, 1, 2, 3, 4];
  const small = size === 'small';
  return (
    <svg
      viewBox="0 0 120 70"
      width={small ? 72 : '100%'}
      style={small ? { flex: 'none' } : { maxWidth: 220, display: 'block' }}
      role="img"
      aria-label={LABELS[kind].alt}
    >
      <rect x="0" y="0" width="120" height="70" rx="8" fill="#f6f3ec" />
      <Shape kind={kind} />
      {/* ruler: 30 px = 1 cm */}
      <line x1="0" y1="56" x2="120" y2="56" stroke="#8b8577" strokeWidth="0.8" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={t * PX_PER_CM} y1="56" x2={t * PX_PER_CM} y2={t === 0 ? 63 : 62} stroke="#8b8577" strokeWidth="0.8" />
          {!small && t > 0 && (
            <text x={t * PX_PER_CM - 2} y="69" fontSize="6" textAnchor="end" fill="#8b8577" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
              {t} cm
            </text>
          )}
        </g>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1={i * 10} y1="56" x2={i * 10} y2="59" stroke="#8b8577" strokeWidth="0.5" />
      ))}
    </svg>
  );
}

export const LABELS: Record<AmountKind, { name: string; alt: string; size: string }> = {
  touch: { name: 'A touch', alt: 'A touch of paint: a few tiny specks, smaller than 3 millimetres', size: 'a speck on the tip of a knife' },
  drop: { name: 'A drop', alt: 'One drop of paint, about 5 millimetres across', size: 'about 5 mm across' },
  pea: { name: 'Pea-sized', alt: 'A pea-sized blob of paint, about 8 millimetres across', size: 'about 8 mm across' },
  bean: { name: 'Bean-sized', alt: 'A bean-sized blob of paint, about 16 millimetres long', size: 'about 16 mm long' },
  walnut: { name: 'Walnut-sized', alt: 'A walnut-sized blob of paint, about 26 millimetres across', size: 'about 26 mm across' },
  ribbon: { name: 'Ribbon', alt: 'A ribbon of paint squeezed from a tube, about 3 centimetres long', size: 'squeezed straight from the tube' },
  brushload: { name: 'Brushload', alt: 'A brush loaded with paint, about half a millilitre', size: 'what a loaded brush holds' }
};

/** How much paint each picture stands for, in ml, using the person's own calibration. */
export function mlOf(kind: AmountKind, units: Units): number {
  switch (kind) {
    case 'touch':
      return units.peaMl * 0.3;
    case 'drop':
      return DROP_ML;
    case 'pea':
      return units.peaMl;
    case 'bean':
      return beanMl(units);
    case 'walnut':
      return walnutMl(units);
    case 'ribbon':
      return ribbonMlPerCm(units) * 3;
    case 'brushload':
      return BRUSHLOAD_ML;
  }
}

const GUIDE: AmountKind[] = ['touch', 'drop', 'pea', 'bean', 'walnut', 'ribbon', 'brushload'];

/** All the sizes side by side, with how much each holds. */
export function AmountGuide({ units }: { units: Units }) {
  return (
    <div className="amount-guide">
      {GUIDE.map((k) => (
        <figure key={k} className="amount-card">
          <AmountPicture kind={k} />
          <figcaption>
            <b>{LABELS[k].name}</b>
            <span>{LABELS[k].size}</span>
            <span>
              {k === 'ribbon' ? '3 cm ≈ ' : '≈ '}
              {formatMl(mlOf(k, units))} ml
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
