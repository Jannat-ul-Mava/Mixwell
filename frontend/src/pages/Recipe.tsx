import { useMemo, useState } from 'react';
import { GroundPicker, Page, Segmented, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { groundName } from '../lib/grounds';
import { colourName } from '../lib/color';
import { matchLabel, paintHex, solveRecipes, type PaintMode } from '../lib/mixer';
import { MEDIUMS } from '../lib/medium';
import { amountPictureKind, describeAmount, formatMl, totalPaintMl } from '../lib/units';
import { AmountPicture } from '../components/AmountPicture';

function partsText(n: number): string {
  if (n === 0.5) return '½ part';
  if (n === 1) return '1 part';
  const whole = Math.floor(n);
  return n % 1 === 0.5 ? `${whole}½ parts` : `${n} parts`;
}

export function Recipe() {
  const s = useStore();
  const { palette, selectedColour, customHex, paints, medium, units, groundHex, set, go } = s;
  const [mode, setMode] = useState<PaintMode>(MEDIUMS[medium ?? 'acrylic'].mode);
  const [batch, setBatch] = useState<'test' | 'full'>('full');
  const [alt, setAlt] = useState(0);

  const chosen = customHex ? null : palette[selectedColour];
  const targetHex = customHex ?? chosen?.hex ?? null;
  const ground = { name: groundName(groundHex), hex: groundHex };

  const recipes = useMemo(
    () => (targetHex ? solveRecipes({ targetHex, paints, mode, groundHex: ground.hex, count: 3 }) : []),
    [targetHex, paints, mode, ground.hex]
  );

  if (!targetHex) {
    return (
      <>
        <TopBar back="palette" />
        <Page title="Pick a colour first" footer={<button className="btn" onClick={() => go('palette')}>Back to colours</button>}>
          <p className="lead">Choose one of the colours from your picture to see how to mix it.</p>
        </Page>
      </>
    );
  }

  const recipe = recipes[Math.min(alt, Math.max(0, recipes.length - 1))];
  const coverage = chosen ? chosen.coverage : 0.05;
  const fullMl = Math.max(1, totalPaintMl(s) * coverage);
  const batchMl = batch === 'test' ? 1 : fullMl;
  const title = customHex ? 'Colour you picked' : `${colourName(targetHex)}`;

  const totalParts = recipe ? recipe.parts.reduce((a, p) => a + p.parts, 0) + recipe.waterParts : 0;
  const rows = recipe
    ? [
        ...recipe.parts.map((p) => ({
          key: p.paint.id,
          name: p.paint.name,
          hex: paintHex(p.paint),
          parts: p.parts,
          ml: (p.parts / totalParts) * batchMl,
          kind: p.paint.form,
          isWater: false
        })),
        ...(recipe.waterParts > 0
          ? [{
              key: 'water',
              name: 'Clean water',
              hex: '#CFE4F0',
              parts: recipe.waterParts,
              ml: (recipe.waterParts / totalParts) * batchMl,
              kind: 'water' as const,
              isWater: true
            }]
          : [])
      ]
    : [];

  // Anything smaller than about half a pea is only "a touch" and cannot be measured out.
  const smallest = units.peaMl * 0.6;
  const tiniest = rows.filter((r) => !r.isWater && r.ml < smallest);
  const drift = batch === 'test' && tiniest.length > 0;
  const minBatch = recipe
    ? Math.ceil(Math.max(...rows.filter((r) => !r.isWater).map((r) => smallest / (r.parts / totalParts))) * 10) / 10
    : 0;

  return (
    <>
      <TopBar back="palette" />
      <Page
        title={title}
        footer={
          <>
            <button className="btn link" onClick={() => go('medium')}>Consistency and drying times</button>
            <button className="btn" onClick={() => go('palette')}>Back to all colours</button>
          </>
        }
      >
        <span className="small" style={{ marginTop: -10 }}>
          {customHex ? 'A single point from your picture.' : `${Math.round(coverage * 100)}% of the picture`} · needs about {formatMl(fullMl)} ml for the whole painting
        </span>

        <div className="split"><div className="col sticky">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow stack" style={{ gap: 6 }}>
            <div className="swatch" style={{ height: 110, background: targetHex }} role="img" aria-label="Target colour from the picture" />
            <span className="small" style={{ fontWeight: 500 }}>Target from the picture</span>
          </div>
          <div className="grow stack" style={{ gap: 6 }}>
            <div
              className="swatch"
              style={{ height: 110, background: ground.hex, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              role="img"
              aria-label={`Preview of the mix on ${ground.name}`}
            >
              {recipe && <div style={{ width: 96, height: 64, borderRadius: 8, background: recipe.appearsAs }} />}
            </div>
            <span className="small" style={{ fontWeight: 500 }}>Your mix on {ground.name.toLowerCase()}</span>
          </div>
        </div>

        {recipe ? (
          <div className="note" style={{ background: recipe.deltaE < 10 ? 'var(--accent-soft)' : 'var(--warn-bg)' }}>
            <span style={{ color: 'var(--ink)' }}>
              <b>{matchLabel(recipe.deltaE)}.</b>{' '}
              {recipe.deltaE < 5
                ? 'This mix should look like your target.'
                : recipe.deltaE < 10
                  ? `With ${ground.name.toLowerCase()} showing through, expect a small difference. Test a swatch first.`
                  : mode === 'opaque'
                    ? 'Your paints cannot make this colour exactly. This is the closest match; add a coat or an undercoat to get nearer.'
                    : 'See-through paint is changed a lot by the ground. Test on a scrap first, or try another canvas colour.'}
            </span>
          </div>
        ) : (
          <div className="warn">No recipe found. Add at least two paints in "Your paints".</div>
        )}

        <div className="stack" style={{ gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Type of paint</span>
          <Segmented
            label="Type of paint"
            value={mode}
            onChange={(m) => { setMode(m); setAlt(0); }}
            options={[{ label: 'Opaque', value: 'opaque' as const }, { label: 'Watercolour (see-through)', value: 'watercolour' as const }]}
          />
        </div>

        <div className="stack" style={{ gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Canvas colour</span>
          <GroundPicker value={groundHex} onChange={(hex) => set({ groundHex: hex })} />
        </div>

        {recipes.length > 1 && (
          <div className="stack" style={{ gap: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Other ways to mix it</span>
            <div className="seg" role="group" aria-label="Recipe options">
              {recipes.map((r, i) => (
                <button key={i} className={'chip' + (i === alt ? ' on' : '')} aria-pressed={i === alt} onClick={() => setAlt(i)}>
                  Option {i + 1}
                  <span style={{ display: 'block', fontSize: 11, fontWeight: 400, opacity: 0.85 }}>{r.parts.length} {r.parts.length === 1 ? 'paint' : 'paints'}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="stack" style={{ gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>How much to mix</span>
          <Segmented
            label="Batch size"
            value={batch}
            onChange={setBatch}
            options={[
              { label: 'Small test · 1 ml', value: 'test' as const },
              { label: `Full · ${formatMl(fullMl)} ml`, value: 'full' as const }
            ]}
          />
        </div>

        </div><div className="col">
        {drift && (
          <div className="warn" role="alert">
            <b>Small batches drift.</b> Some ingredients are only a touch here, so a test this small will not match your full batch. For a trustworthy test, mix at least {minBatch.toFixed(1)} ml, or mix the full painting amount once.
          </div>
        )}

        {recipe && (
          <div className="card stack" style={{ gap: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>Recipe</span>
              <span className="small">{formatMl(batchMl)} ml{batch === 'full' ? `, includes ${s.sparePercent}% spare` : ''}</span>
            </div>
            <button className="btn link" style={{ justifyContent: 'flex-start', padding: 0, minHeight: 44, margin: '-6px 0' }} onClick={() => go('glossary')}>
              <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: 12, border: '1.5px solid var(--accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>?</span>
              What do pea-sized, brushload and parts mean?
            </button>
            <div className="mixbar" role="img" aria-label="Proportions of each paint in the mix">
              {rows.map((r) => <div key={r.key} style={{ flex: `${r.parts} 1 0`, background: r.hex }} />)}
            </div>
            <div>
              {rows.map((r) => (
                <div key={r.key} className="row" style={{ minHeight: 56, padding: '8px 0', borderTop: '1px solid var(--line-soft)' }}>
                  <span className="dot" style={{ width: 32, height: 32, background: r.hex }} />
                  <span className="grow stack" style={{ gap: 2 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{r.name}</span>
                    <span className="small">{partsText(r.parts)} · {Math.round((r.parts / totalParts) * 100)}%</span>
                  </span>
                  <AmountPicture kind={amountPictureKind(r.ml, r.kind, units)} size="small" />
                  <span className="stack" style={{ gap: 2, alignItems: 'flex-end' }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{describeAmount(r.ml, r.kind, units)}</span>
                    <span className="small">{formatMl(r.ml)} ml</span>
                  </span>
                </div>
              ))}
            </div>
            <span className="small">
              {mode === 'opaque'
                ? 'Add the smallest amounts last, a little at a time. Mix on your palette until there are no streaks.'
                : 'Watercolour: lighten with water, not white paint. The paper or canvas colour shows through, so test on your own ground.'}
              {' '}If a mix runs short, make the whole amount again in the same parts, because two small batches rarely match.
            </span>
          </div>
        )}

        <div className="note">
          <b className="t">Test swatch first</b>
          1. Mix one bean-sized amount. 2. Paint a dab on scrap paper or canvas in your ground colour. 3. Let it dry, because paint often dries a little darker. 4. Hold it next to the screen and compare. Screens differ, so trust the swatch over the screen.
        </div>
        </div></div>
      </Page>
    </>
  );
}
