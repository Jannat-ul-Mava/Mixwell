import { GroundPicker, Page, Segmented, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { SHAPES, canvasAreaCm2, canvasSizeValid, totalPaintMl, type CanvasShape } from '../lib/units';

const PRESETS: Record<CanvasShape, { label: string; a: number; b: number }[]> = {
  rectangle: [
    { label: 'A4', a: 21, b: 29.7 },
    { label: '30 × 40', a: 30, b: 40 },
    { label: '40 × 50', a: 40, b: 50 },
    { label: '50 × 70', a: 50, b: 70 }
  ],
  square: [20, 30, 40, 50].map((n) => ({ label: `${n} × ${n}`, a: n, b: n })),
  circle: [20, 30, 40, 50].map((n) => ({ label: `${n} cm`, a: n, b: n })),
  oval: [
    { label: '20 × 30', a: 20, b: 30 },
    { label: '30 × 40', a: 30, b: 40 },
    { label: '40 × 50', a: 40, b: 50 }
  ],
  triangle: [
    { label: '30 × 30', a: 30, b: 30 },
    { label: '40 × 40', a: 40, b: 40 },
    { label: '50 × 40', a: 50, b: 40 }
  ]
};

function ShapeIcon({ shape }: { shape: CanvasShape }) {
  const common = { width: 34, height: 34, viewBox: '0 0 34 34', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (shape) {
    case 'rectangle':
      return <svg {...common}><rect x="4" y="9" width="26" height="16" rx="1.5" /></svg>;
    case 'square':
      return <svg {...common}><rect x="7" y="7" width="20" height="20" rx="1.5" /></svg>;
    case 'circle':
      return <svg {...common}><circle cx="17" cy="17" r="11" /></svg>;
    case 'oval':
      return <svg {...common}><ellipse cx="17" cy="17" rx="13" ry="9" /></svg>;
    case 'triangle':
      return <svg {...common}><path d="M17 6 L30 28 H4 Z" /></svg>;
  }
}

export function Canvas() {
  const s = useStore();
  const { shape, widthCm, heightCm, coats, thickness, sparePercent, groundHex, set, go } = s;
  const def = SHAPES.find((x) => x.id === shape)!;
  const valid = canvasSizeValid(shape, widthCm, heightCm);
  const area = valid ? canvasAreaCm2(shape, widthCm, heightCm) : 0;
  const total = valid ? totalPaintMl({ shape, widthCm, heightCm, coats, thickness, sparePercent }) : 0;
  const presets = PRESETS[shape];
  const activePreset = presets.findIndex((p) => p.a === widthCm && p.b === heightCm);

  function pickShape(next: CanvasShape) {
    // Keep sensible numbers when the shape changes, so the estimate never shows nonsense.
    const first = PRESETS[next].find((p) => p.a === widthCm && p.b === heightCm) ?? PRESETS[next][1] ?? PRESETS[next][0];
    set({ shape: next, widthCm: first.a, heightCm: first.b });
  }

  const sizeText =
    shape === 'circle'
      ? `${widthCm} cm across`
      : shape === 'square'
        ? `${widthCm} × ${widthCm} cm`
        : `${widthCm} × ${heightCm} cm`;

  return (
    <>
      <TopBar back="paints" />
      <Page
        step={3}
        label="Step 3 of 5 · Canvas and plan"
        title="What are you painting on?"
        footer={
          <>
            <button className="btn link" onClick={() => go('calibrate')}>Calibrate my paint units</button>
            <button className="btn" disabled={!valid} onClick={() => go('medium')}>
              See the best paint for this picture
            </button>
          </>
        }
      >
        <div className="split">
          <div className="col">
            <div className="stack" style={{ gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Shape of the canvas</span>
              <div className="shape-row" role="group" aria-label="Canvas shape">
                {SHAPES.map((sh) => (
                  <button
                    key={sh.id}
                    className={'shape-btn' + (sh.id === shape ? ' on' : '')}
                    aria-pressed={sh.id === shape}
                    onClick={() => pickShape(sh.id)}
                  >
                    <ShapeIcon shape={sh.id} />
                    <span>{sh.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Size</span>
              <div className="row wrap" role="group" aria-label="Common sizes">
                {presets.map((p, i) => (
                  <button
                    key={p.label}
                    className={'chip' + (i === activePreset ? ' on' : '')}
                    aria-pressed={i === activePreset}
                    onClick={() => set({ widthCm: p.a, heightCm: p.b })}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="row" style={{ alignItems: 'flex-end' }}>
                <label className="field grow">
                  {def.first} (cm)
                  <input type="number" inputMode="decimal" min={5} max={400} value={widthCm || ''} onChange={(e) => set({ widthCm: Number(e.target.value) })} />
                </label>
                {def.second && (
                  <>
                    <span style={{ height: 48, display: 'flex', alignItems: 'center', color: 'var(--muted)' }} aria-hidden="true">×</span>
                    <label className="field grow">
                      {def.second} (cm)
                      <input type="number" inputMode="decimal" min={5} max={400} value={heightCm || ''} onChange={(e) => set({ heightCm: Number(e.target.value) })} />
                    </label>
                  </>
                )}
              </div>
              {!valid && <span className="small" style={{ color: 'var(--danger)' }}>Enter a size between 5 and 400 cm.</span>}
              {shape === 'triangle' && <span className="small">Base is the bottom edge; height is straight up from it to the point.</span>}
              {shape === 'oval' && <span className="small">Width and height are the longest distances across.</span>}
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Canvas colour (the ground)</span>
              <GroundPicker value={groundHex} onChange={(hex) => set({ groundHex: hex })} />
            </div>
          </div>

          <div className="col">
            <div className="stack" style={{ gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Coats of paint on each area</span>
              <Segmented
                label="Coats"
                value={coats}
                onChange={(v) => set({ coats: v })}
                options={[{ label: '1 coat', value: 1 }, { label: '2 coats', value: 2 }, { label: '3 coats', value: 3 }]}
              />
              <span className="small">Not sure? Two coats is common for opaque paint.</span>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>How thick will you paint?</span>
              <Segmented
                label="Thickness"
                value={thickness}
                onChange={(v) => set({ thickness: v })}
                options={[{ label: 'Thin wash', value: 0 as const }, { label: 'Normal', value: 1 as const }, { label: 'Thick', value: 2 as const }]}
              />
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Spare paint</span>
              <Segmented
                label="Spare paint"
                value={sparePercent}
                onChange={(v) => set({ sparePercent: v })}
                options={[{ label: '10%', value: 10 }, { label: '20%', value: 20 }, { label: '30%', value: 30 }]}
              />
              <span className="small">Extra paint so you mix once and never have to remix a colour that no longer matches.</span>
            </div>

            <div className="note" aria-live="polite">
              <span style={{ fontSize: 13, fontWeight: 500 }}>Estimated mixed paint for the whole picture</span>
              <span className="bigtext" style={{ color: 'var(--ink)' }}>about {total.toFixed(1)} ml</span>
              <span className="small" style={{ color: 'var(--ink-2)' }}>
                {def.label.toLowerCase()}, {sizeText}: {Math.round(area)} cm² to paint · {coats} {coats === 1 ? 'coat' : 'coats'} · {sparePercent}% spare. A rough estimate; calibrating your units makes it more accurate.
              </span>
            </div>
          </div>
        </div>
      </Page>
    </>
  );
}
