import { useMemo, useState, type KeyboardEvent } from 'react';
import { Page, Segmented, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { colourName } from '../lib/color';
import { mixHexes } from '../lib/mixer';
import {
  BLACK,
  HARMONIES,
  WHEEL,
  WHITE,
  harmonyColours,
  nearestWheelIndex,
  variations,
  type HarmonyId
} from '../lib/wheel';

const C = 170; // centre of the drawing
const R_HOLE = 50;
const R_RINGS = [50, 82, 114, 146]; // tint ring, pure ring, shade ring

function polar(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
}

function wedge(i: number, r1: number, r2: number): string {
  const start = i * 30 - 15;
  const end = i * 30 + 15;
  const [x1, y1] = polar(r2, start);
  const [x2, y2] = polar(r2, end);
  const [x3, y3] = polar(r1, end);
  const [x4, y4] = polar(r1, start);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`;
}

type Temp = 'all' | 'warm' | 'cool';
const BALANCE: Record<number, number[]> = { 1: [100], 2: [70, 30], 3: [60, 30, 10], 4: [50, 30, 15, 5] };

export function Wheel() {
  const { palette, setCustomHex, go } = useStore();
  const [base, setBase] = useState<number>(() => (palette[0] ? nearestWheelIndex(palette[0].hex) ?? 4 : 4));
  const [harmonyId, setHarmonyId] = useState<HarmonyId>('complementary');
  const [temp, setTemp] = useState<Temp>('all');
  const [mono, setMono] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const harmony = HARMONIES.find((h) => h.id === harmonyId)!;
  const colours = useMemo(() => harmonyColours(harmony, base), [harmony, base]);
  const members = useMemo(() => new Set(colours.map((c) => c.index)), [colours]);
  const baseColour = WHEEL[base];
  const opposite = WHEEL[(base + 6) % 12];
  const vars = useMemo(() => variations(baseColour.hex), [baseColour.hex]);
  const rings = useMemo(
    () =>
      WHEEL.map((w) => ({
        tint: mixHexes([{ hex: w.hex, weight: 0.55 }, { hex: WHITE, weight: 0.45 }]),
        pure: w.hex,
        shade: mixHexes([{ hex: w.hex, weight: 0.7 }, { hex: BLACK, weight: 0.3 }])
      })),
    []
  );
  const balance = BALANCE[Math.min(4, colours.length)];

  function mix(hex: string) {
    setCustomHex(hex);
    go('recipe', { backTo: 'wheel' });
  }

  function pick(i: number) {
    setBase(i);
    setNote(null);
  }
  function onKey(e: KeyboardEvent, i: number) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(i);
    }
  }
  function fromPicture(hex: string) {
    const i = nearestWheelIndex(hex);
    if (i === null) setNote(`${colourName(hex)} is a neutral, so it has no place on the wheel. Pick one of its neighbours instead.`);
    else pick(i);
  }

  return (
    <>
      <TopBar back="reference" title="Colour wheel" />
      <Page title="Which colours go well together?">
        <p className="lead">Tap a colour on the wheel, then choose how you want to match it. Colours marked with a thick outline are the ones that suit each other.</p>

        <div className="split">
          <div className="col sticky">
            <svg
              viewBox="0 0 340 340"
              role="group"
              aria-label="Colour wheel with twelve colours"
              style={{ width: '100%', maxWidth: 420, margin: '0 auto', display: 'block', filter: mono ? 'grayscale(1)' : 'none' }}
            >
              {WHEEL.map((w, i) => {
                const inFilter = temp === 'all' || w.temperature === temp;
                const isMember = members.has(i);
                const opacity = inFilter ? (isMember ? 1 : 0.4) : 0.15;
                return (
                  <g
                    key={w.name}
                    role="button"
                    tabIndex={0}
                    aria-label={`${w.name}${i === base ? ', selected' : ''}`}
                    aria-pressed={i === base}
                    onClick={() => pick(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    style={{ cursor: 'pointer', opacity, outline: 'none' }}
                    className="wheel-seg"
                  >
                    <path d={wedge(i, R_RINGS[2], R_RINGS[3])} fill={rings[i].shade} stroke="#fbfaf7" strokeWidth="1.5" />
                    <path d={wedge(i, R_RINGS[1], R_RINGS[2])} fill={rings[i].pure} stroke="#fbfaf7" strokeWidth="1.5" />
                    <path d={wedge(i, R_RINGS[0], R_RINGS[1])} fill={rings[i].tint} stroke="#fbfaf7" strokeWidth="1.5" />
                  </g>
                );
              })}
              {WHEEL.map((w, i) =>
                members.has(i) ? (
                  <path
                    key={'o' + w.name}
                    d={wedge(i, R_RINGS[0], R_RINGS[3])}
                    fill="none"
                    stroke="#1a1a1a"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                ) : null
              )}
              <circle cx={polar(158, base * 30)[0]} cy={polar(158, base * 30)[1]} r="6" fill="#fff" stroke="#1a1a1a" strokeWidth="2.5" pointerEvents="none" />
              <circle cx={C} cy={C} r={R_HOLE - 4} fill="#fbfaf7" />
              <text x={C} y={C - 2} textAnchor="middle" fontSize="13" fontWeight="600" fill="#1a1a1a" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
                {baseColour.name.includes('-') ? baseColour.name.split('-')[0] + '-' : baseColour.name}
              </text>
              <text x={C} y={C + 13} textAnchor="middle" fontSize="13" fontWeight="600" fill="#1a1a1a" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
                {baseColour.name.includes('-') ? baseColour.name.split('-')[1] : ''}
              </text>
            </svg>
            <span className="small" style={{ textAlign: 'center' }}>Outer ring: darker (shade). Middle: pure colour. Inner ring: lighter (tint).</span>

            <div className="row wrap" role="group" aria-label="Pick a colour by name">
              {WHEEL.map((w, i) => (
                <button
                  key={w.name}
                  className="swatch-btn"
                  style={{ background: w.hex, width: 36, height: 36 }}
                  title={w.name}
                  aria-label={w.name}
                  aria-pressed={i === base}
                  onClick={() => pick(i)}
                />
              ))}
            </div>

            {palette.length > 0 && (
              <div className="stack" style={{ gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Start from a colour in my picture</span>
                <div className="row wrap" style={{ gap: 8 }}>
                  {palette.map((c, i) => (
                    <button key={i} className="swatch-btn" style={{ background: c.hex, width: 36, height: 36 }} aria-label={`Colour ${i + 1} from my picture, ${colourName(c.hex)}`} title={colourName(c.hex)} onClick={() => fromPicture(c.hex)} />
                  ))}
                </div>
                {note && <span className="small" role="status">{note}</span>}
              </div>
            )}

            <Segmented
              label="Show warm or cool colours"
              value={temp}
              onChange={setTemp}
              options={[{ label: 'All', value: 'all' as const }, { label: 'Warm', value: 'warm' as const }, { label: 'Cool', value: 'cool' as const }]}
            />
            <button className={'chip'+(mono ? ' on' : '')} aria-pressed={mono} onClick={() => setMono(!mono)}>
              See the wheel in black and white
            </button>
          </div>

          <div className="col">
            <div className="card stack" style={{ gap: 10 }}>
              <div className="row">
                <span className="dot" style={{ width: 48, height: 48, borderRadius: 10, background: baseColour.hex }} />
                <span className="grow stack" style={{ gap: 2 }}>
                  <span style={{ fontSize: 16, fontWeight: 600 }}>{baseColour.name}</span>
                  <span className="small">
                    {baseColour.kind === 'primary' ? 'A primary colour' : baseColour.kind === 'secondary' ? 'A secondary colour' : 'A tertiary colour'} · {baseColour.temperature === 'warm' ? 'warm' : 'cool'} · opposite is {opposite.name.toLowerCase()}
                  </span>
                </span>
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <h2>How do you want to match it?</h2>
              <div className="row wrap" role="group" aria-label="Way to match colours">
                {HARMONIES.map((h) => (
                  <button key={h.id} className={'chip' + (h.id === harmonyId ? ' on' : '')} aria-pressed={h.id === harmonyId} onClick={() => setHarmonyId(h.id)}>
                    {h.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="card stack" style={{ gap: 12 }} aria-live="polite">
              <span style={{ fontSize: 15, fontWeight: 600 }}>{harmony.name}: {harmony.summary}</span>
              <span style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--ink-2)' }}>{harmony.tip}</span>
              <div>
                {colours.map((c) => (
                  <div key={c.name} className="row" style={{ minHeight: 56, padding: '8px 0', borderTop: '1px solid var(--line-soft)' }}>
                    <span className="dot" style={{ width: 36, height: 36, borderRadius: 8, background: c.hex }} />
                    <span className="grow stack" style={{ gap: 1 }}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{c.name}</span>
                      <span className="small">{c.hex}</span>
                    </span>
                    <button className="btn outline" style={{ minHeight: 44, padding: '0 14px' }} onClick={() => mix(c.hex)} aria-label={`Mix ${c.name}`}>
                      Mix this
                    </button>
                  </div>
                ))}
              </div>
              <div className="stack" style={{ gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>A balanced way to use them</span>
                <div className="mixbar" role="img" aria-label={`Share of each colour: ${balance.join(', ')} percent`}>
                  {colours.slice(0, balance.length).map((c, i) => (
                    <div key={c.name} style={{ flex: `${balance[i]} 1 0`, background: c.hex }} />
                  ))}
                </div>
                <span className="small">
                  {balance.length >= 3
                    ? 'The 60-30-10 rule: about 60% of the painting in the main colour, 30% in the second, and 10% in the third as a small accent.'
                    : balance.length === 2
                      ? 'About 70% of the painting in the main colour and 30% in the other, so neither fights for attention.'
                      : 'Use the lightest and darkest versions sparingly, and let the middle one do most of the work.'}
                </span>
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <h2>Lighter, darker, duller</h2>
              <span className="small">Three ways to change {baseColour.name.toLowerCase()} without changing its hue. Tap one to get its recipe.</span>
              <div className="card stack" style={{ gap: 12 }}>
                {([['Tint', 'add white to make it lighter', vars.tints], ['Shade', 'add black to make it darker', vars.shades], ['Tone', 'add grey to make it duller', vars.tones]] as const).map(([name, how, list]) => (
                  <div key={name} className="stack" style={{ gap: 6 }}>
                    <span style={{ fontSize: 13 }}><b>{name}s</b> · {how}</span>
                    <div className="row" style={{ gap: 8 }}>
                      <span className="dot" style={{ width: 40, height: 40, borderRadius: 8, background: baseColour.hex }} title={`${baseColour.name}, as it is`} />
                      {list.map((v) => (
                        <button key={v.label} className="swatch-btn" style={{ width: 40, height: 40, borderRadius: 8, background: v.hex }} aria-label={`Mix ${name.toLowerCase()} of ${baseColour.name}, ${v.label} ${name === 'Tint' ? 'white' : name === 'Shade' ? 'black' : 'grey'}`} title={v.label} onClick={() => mix(v.hex)} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <h2>How colours mix</h2>
              <div className="card stack" style={{ gap: 12 }}>
                <MixRow title="Primary" text="Red, yellow and blue. You cannot make them by mixing other colours, so they are where all mixing starts." hexes={[WHEEL[4].hex, WHEEL[0].hex, WHEEL[8].hex]} />
                <MixRow title="Secondary" text="Orange, green and violet. Each is two primaries mixed in equal parts: red + yellow = orange, yellow + blue = green, blue + red = violet." hexes={[WHEEL[2].hex, WHEEL[10].hex, WHEEL[6].hex]} />
                <MixRow title="Tertiary" text="The six in between, like red-orange or blue-green. Each is a primary mixed with the secondary beside it." hexes={[WHEEL[1].hex, WHEEL[3].hex, WHEEL[5].hex, WHEEL[7].hex, WHEEL[9].hex, WHEEL[11].hex]} />
                <span className="small">Real paints are never perfectly pure, so two primaries can give a duller colour than the wheel shows. Mixwell works from how your own paints really mix.</span>
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <h2>Warm and cool</h2>
              <div className="card stack" style={{ gap: 8 }}>
                <span style={{ fontSize: 14, lineHeight: 1.5 }}><b>Warm</b> colours (red-violet through to yellow) feel close and energetic. <b>Cool</b> colours (yellow-green through to violet) feel calm and far away.</span>
                <span className="small">Use warm colours for what should come forward in your picture and cool colours for what should sit back. Use the Warm and Cool buttons under the wheel to see them.</span>
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <h2>If some colours look alike to you</h2>
              <div className="card stack" style={{ gap: 8 }}>
                <span className="small" style={{ color: 'var(--ink-2)' }}>About 1 in 12 men and 1 in 200 women see reds and greens differently. These tips help whoever is painting or looking.</span>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, lineHeight: 1.5 }}>
                  <li><b>Check light and dark, not just colour.</b> Squint, or turn a photo of your painting to black and white. If two colours look the same in grey, they will be hard to tell apart. Try "See the wheel in black and white".</li>
                  <li><b>Blue and orange are the easiest pair</b> for most people to tell apart. Red next to green is the hardest.</li>
                  <li><b>Pink, grey, brown, green and orange can blur together.</b> Put a clear difference in lightness between neighbours.</li>
                  <li><b>Use names, not just eyes.</b> Write the paint names on your palette. Mixwell always shows the colour name and the recipe, so you do not have to judge by eye alone.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Page>
    </>
  );
}

function MixRow({ title, text, hexes }: { title: string; text: string; hexes: string[] }) {
  return (
    <div className="row" style={{ alignItems: 'flex-start' }}>
      <span className="row" style={{ gap: 0, flex: 'none', width: 64, flexWrap: 'wrap' }} aria-hidden="true">
        {hexes.map((h) => (
          <span key={h} style={{ width: 20, height: 20, background: h, borderRadius: 4, border: '1px solid var(--line)', margin: 1 }} />
        ))}
      </span>
      <span className="stack" style={{ gap: 2 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{title}</span>
        <span style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--ink-2)' }}>{text}</span>
      </span>
    </div>
  );
}
