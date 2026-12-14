import { useEffect, useMemo, useState } from 'react';
import { Page, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { describeTraits } from '../lib/traits';
import { MEDIUMS, recommendMediums } from '../lib/medium';
import { hexToLab } from '../lib/color';
import { askAdvice, type Advice } from '../lib/api';
import { aiUnavailableReason } from '../lib/aiStatus';

const TAG_CLASS = { 'Best fit': 'best', Good: 'good', Tricky: 'tricky' } as const;

export function Medium() {
  const { traits, palette, medium, set, go, image, backend, userKey } = useStore();
  const [advice, setAdvice] = useState<Advice | null>(null);
  const [asking, setAsking] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  const fits = useMemo(() => {
    if (!traits) return [];
    const hasHighlights = palette.some((c) => c.coverage > 0.02 && hexToLab(c.hex)[0] > 85);
    return recommendMediums(traits, hasHighlights);
  }, [traits, palette]);

  const selectedId = medium ?? fits[0]?.id ?? 'acrylic';
  const info = MEDIUMS[selectedId];
  const phrases = traits ? describeTraits(traits) : [];
  const aiOff = aiUnavailableReason(backend, !!userKey);

  // The advice is about one medium and one picture, so forget it when either changes.
  useEffect(() => {
    setAdvice(null);
    setAdviceError(null);
  }, [selectedId, image]);

  async function ask() {
    if (!image || !traits) return;
    setAsking(true);
    setAdviceError(null);
    try {
      setAdvice(await askAdvice(image.pixels, selectedId, traits));
    } catch (e) {
      setAdviceError(e instanceof Error ? e.message : 'Could not get advice.');
    } finally {
      setAsking(false);
    }
  }

  return (
    <>
      <TopBar back="canvas" />
      <Page
        step={4}
        label="Step 4 of 5 · Best paint for this picture"
        title="Best paint for this picture"
        footer={
          <button
            className="btn"
            onClick={() => {
              set({ medium: selectedId });
              go('palette');
            }}
          >
            Find my colours
          </button>
        }
      >
        <div className="split">
          <div className="col">
            <div className="stack" style={{ gap: 8 }}>
              <span className="lead">What Mixwell sees in your picture:</span>
              <div className="row wrap" style={{ gap: 8 }}>
                {phrases.map((p) => (
                  <span key={p} className="chip-static">{p}</span>
                ))}
              </div>
            </div>

            <div className="stack">
              {fits.map((f) => {
                const m = MEDIUMS[f.id];
                const on = f.id === selectedId;
                return (
                  <button key={f.id} className={'fit' + (on ? ' on' : '')} aria-pressed={on} onClick={() => set({ medium: f.id })}>
                    <span className="row" style={{ justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 16, fontWeight: 600 }}>{m.name}</span>
                      <span className={'tag ' + TAG_CLASS[f.tag]}>{f.tag}</span>
                    </span>
                    <span style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--ink-2)' }}>{f.why}</span>
                  </button>
                );
              })}
            </div>
            <span className="small" style={{ marginTop: -6 }}>
              This is a starting point from how smooth or detailed your picture is. You know your own style, so pick whichever you like.
            </span>

            <div className="note">
              <b className="t">Want a deeper read?</b>
              <span>An AI model looks at your picture and explains how to paint it in {info.name.toLowerCase()}. Your picture is sent only when you tap the button.</span>
              {advice && (
                <div className="stack" style={{ gap: 10, background: 'var(--surface)', borderRadius: 12, padding: 12, color: 'var(--ink)' }} aria-live="polite">
                  <span style={{ fontSize: 14, lineHeight: 1.5 }}>{advice.summary}</span>
                  {advice.tips.length > 0 && (
                    <div className="stack" style={{ gap: 4 }}>
                      <b style={{ fontSize: 13 }}>Tips</b>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
                        {advice.tips.map((t, i) => <li key={i}>{t}</li>)}
                      </ul>
                    </div>
                  )}
                  {advice.watch_out.length > 0 && (
                    <div className="stack" style={{ gap: 4 }}>
                      <b style={{ fontSize: 13 }}>Watch out for</b>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
                        {advice.watch_out.map((t, i) => <li key={i}>{t}</li>)}
                      </ul>
                    </div>
                  )}
                  <span className="small">AI advice can be wrong. Treat it as a second opinion.</span>
                </div>
              )}
              {adviceError && <div className="error" role="alert">{adviceError}</div>}
              {aiOff && <span className="small">{aiOff}</span>}
              <button className="btn outline" style={{ marginTop: 4 }} disabled={aiOff !== null || asking} onClick={() => void ask()}>
                {asking ? 'Thinking…' : advice ? 'Ask again' : 'Ask AI about this picture'}
              </button>
            </div>
          </div>

          <div className="col">
            <div className="stack" style={{ gap: 6 }}>
              <h2>{info.name}: paint consistency</h2>
              <span className="small">How runny or thick to keep the paint.</span>
              <div className="stack" style={{ gap: 0, marginTop: 6 }}>
                {info.consistency.map((c) => (
                  <div key={c.area} style={{ padding: '12px 0', borderTop: '1px solid var(--line-soft)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{c.area}: {c.how}</span>
                    <span style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--muted)' }}>{c.tip}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="stack" style={{ gap: 6 }}>
              <h2>Drying and waiting</h2>
              <div className="card stack" style={{ gap: 10, marginTop: 6 }}>
                {info.dry.map((d) => (
                  <div key={d.label} className="kv"><span>{d.label}</span><span>{d.value}</span></div>
                ))}
              </div>
              <span className="small">{info.dryNote}</span>
            </div>

            <div className="stack" style={{ gap: 6 }}>
              <h2>Your layer plan</h2>
              <span className="small">Typical ranges. Thickness, warmth and humidity change them.</span>
              <div className="stack" style={{ gap: 0, marginTop: 6 }}>
                {info.plan.map((p, i) => (
                  <div key={p.what} className="row" style={{ alignItems: 'flex-start', padding: '12px 0', borderTop: '1px solid var(--line-soft)' }}>
                    <span style={{ width: 28, height: 28, borderRadius: 14, background: 'var(--ink)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, flex: 'none' }}>{i + 1}</span>
                    <span className="stack" style={{ gap: 2 }}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{p.what}</span>
                      <span style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--muted)' }}>Then wait: {p.wait}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Page>
    </>
  );
}
