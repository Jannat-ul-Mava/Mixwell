import { useState } from 'react';
import { Page, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { DEFAULT_PEA_ML, DROP_ML, ML_PER_100CM2_NORMAL, beanMl, unitsFromCalibration, walnutMl } from '../lib/units';

const f2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2);

export function Calibrate() {
  const { units, set, goBack } = useStore();
  const currentPeas = Math.max(1, Math.min(12, Math.round(ML_PER_100CM2_NORMAL / units.peaMl)));
  const [n, setN] = useState(currentPeas);
  const preview = unitsFromCalibration(n);
  const ratio = preview.peaMl / DEFAULT_PEA_ML;

  return (
    <>
      <TopBar back="canvas" />
      <Page
        narrow
        title="Teach Mixwell your hand"
        footer={
          <button
            className="btn"
            onClick={() => {
              set({ units: preview });
              goBack('canvas');
            }}
          >
            Save and update my plan
          </button>
        }
      >
        <p className="lead">
          A "pea-sized" squeeze is different for everyone. Do this once and every amount in the app will match how you paint.
        </p>

        <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            'Squeeze pea-sized blobs of Titanium White onto your palette.',
            'Paint a 10 × 10 cm square, one coat at normal thickness, until it is evenly covered.',
            'Enter how many blobs you used.'
          ].map((t, i) => (
            <li key={t} className="row" style={{ alignItems: 'flex-start' }}>
              <span style={{ width: 28, height: 28, borderRadius: 14, background: 'var(--ink)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, flex: 'none' }}>{i + 1}</span>
              <span style={{ fontSize: 14, lineHeight: 1.45 }}>{t}</span>
            </li>
          ))}
        </ol>

        <div className="card row" style={{ justifyContent: 'space-between' }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Pea-sized blobs used</span>
          <div className="row" style={{ gap: 12 }}>
            <button className="icon-btn ring" aria-label="One fewer blob" onClick={() => setN(Math.max(1, n - 1))}>−</button>
            <span className="bigtext" style={{ minWidth: 28, textAlign: 'center' }} aria-live="polite">{n}</span>
            <button className="icon-btn ring" aria-label="One more blob" onClick={() => setN(Math.min(12, n + 1))}>+</button>
          </div>
        </div>

        <div className="note">
          <span style={{ fontWeight: 500 }}>Your units</span>
          <span>
            {ratio > 1.15
              ? 'Your squeezes are bigger than the default, so Mixwell will count fewer of them.'
              : ratio < 0.87
                ? 'Your squeezes are smaller than the default, so Mixwell will count more of them.'
                : 'Your pea-sized squeeze is about the same as the default.'}
          </span>
          {[
            ['Pea-sized', preview.peaMl, DEFAULT_PEA_ML],
            ['Bean-sized', beanMl(preview), beanMl({ peaMl: DEFAULT_PEA_ML })],
            ['Walnut-sized', walnutMl(preview), walnutMl({ peaMl: DEFAULT_PEA_ML })],
            ['Drop (dropper)', DROP_ML, DROP_ML]
          ].map(([name, mine, def]) => (
            <div key={name as string} className="row" style={{ minHeight: 44, justifyContent: 'space-between', borderTop: '1px solid #c9cff0' }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{name as string}</span>
              <span style={{ fontSize: 14 }}><b>{f2(mine as number)} ml</b> <span className="small">default {f2(def as number)} ml</span></span>
            </div>
          ))}
        </div>

        <span className="small">
          Drops from a dropper bottle are a fixed size, so they do not change. Calibrate again if you switch to a different brand of paint.
        </span>
      </Page>
    </>
  );
}
