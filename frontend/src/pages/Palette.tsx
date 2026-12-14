import { useRef, useState, type PointerEvent } from 'react';
import { Icon, Page, Segmented, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { colourName, readableOn } from '../lib/color';
import { sampleAt } from '../lib/palette';
import { formatMl, totalPaintMl } from '../lib/units';

interface Live {
  hex: string;
  /** Position of the finger or pointer inside the picture box, in pixels. */
  x: number;
  y: number;
}

export function Palette() {
  const s = useStore();
  const { image, palette, paletteSize, setPaletteSize, selectedColour, selectColour, customHex, setCustomHex, go } = s;
  const total = totalPaintMl(s);
  const [picking, setPicking] = useState(true);
  const [live, setLive] = useState<Live | null>(null);
  const pressed = useRef(false);

  if (!image) {
    return (
      <>
        <TopBar back="medium" />
        <Page title="No picture yet" footer={<button className="btn" onClick={() => go('reference')}>Add a picture</button>}>
          <p className="lead">Add the picture you want to paint first.</p>
        </Page>
      </>
    );
  }

  /** The colour under the pointer. The picture is letterboxed, so work out where it really is. */
  function read(e: PointerEvent<HTMLImageElement>): Live | null {
    if (!image) return null;
    const r = e.currentTarget.getBoundingClientRect();
    const ar = image.pixels.width / image.pixels.height;
    let w = r.width;
    let h = r.height;
    let ox = 0;
    let oy = 0;
    if (w / h > ar) {
      w = h * ar;
      ox = (r.width - w) / 2;
    } else {
      h = w / ar;
      oy = (r.height - h) / 2;
    }
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const x = Math.min(1, Math.max(0, (px - ox) / w));
    const y = Math.min(1, Math.max(0, (py - oy) / h));
    return { hex: sampleAt(image.pixels, x, y), x: px, y: py };
  }

  function down(e: PointerEvent<HTMLImageElement>) {
    if (!picking) return;
    pressed.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setLive(read(e));
  }
  function move(e: PointerEvent<HTMLImageElement>) {
    if (picking && pressed.current) setLive(read(e));
  }
  function up(e: PointerEvent<HTMLImageElement>) {
    if (!pressed.current) return;
    pressed.current = false;
    const end = read(e);
    if (end) setCustomHex(end.hex);
    setLive(null);
  }
  function cancel() {
    pressed.current = false;
    setLive(null);
  }

  const open = () => go('recipe');

  return (
    <>
      <TopBar back="medium" />
      <Page
        step={5}
        label="Step 5 of 5 · Colours in your picture"
        title={`${palette.length} main colours found`}
        footer={<button className="btn" onClick={open}>Get mix recipe for {customHex ? 'the colour I picked' : `colour ${selectedColour + 1}`}</button>}
      >
        <div className="split">
          <div className="col sticky">
            <div className="stack" style={{ gap: 8 }}>
              <div className="pic">
                <div className="pic-inner">
                <img
                  src={image.url}
                  alt="Your reference picture with numbered colour points"
                  onPointerDown={down}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={cancel}
                  style={{ touchAction: picking ? 'none' : 'auto', cursor: picking ? 'crosshair' : 'default', userSelect: 'none' }}
                  draggable={false}
                />
                {palette.map((c, i) => (
                  <button
                    key={i}
                    className={'pin' + (i === selectedColour && !customHex ? ' on' : '')}
                    style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
                    aria-label={`Colour ${i + 1}, ${colourName(c.hex)}`}
                    onClick={(e) => { e.stopPropagation(); selectColour(i); }}
                  >
                    {i + 1}
                  </button>
                ))}
                {live && (
                  <span
                    className="loupe"
                    style={{ left: live.x, top: live.y, background: live.hex, color: readableOn(live.hex) }}
                    aria-hidden="true"
                  >
                    {live.hex}
                  </span>
                )}
                </div>
              </div>

              <div className="row" style={{ gap: 10 }}>
                <button
                  className={'chip eyedropper' + (picking ? ' on' : '')}
                  aria-pressed={picking}
                  onClick={() => setPicking(!picking)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <Icon name="eyedropper" /> Colour picker {picking ? 'on' : 'off'}
                </button>
                <span className="small grow">
                  {picking
                    ? 'Touch or drag on the picture, then let go to pick that colour. Turn it off to scroll past the picture.'
                    : 'Turn it on to pick any colour from the picture.'}
                </span>
              </div>

              <Segmented
                label="Number of colours"
                value={paletteSize}
                onChange={setPaletteSize}
                options={[{ label: '6 colours', value: 6 }, { label: '8 colours', value: 8 }, { label: '12 colours', value: 12 }]}
              />
            </div>

            {customHex && (
              <div className="card stack" style={{ gap: 10 }} aria-live="polite">
                <div className="row">
                  <span className="dot" style={{ width: 48, height: 48, borderRadius: 10, background: customHex }} />
                  <span className="grow stack" style={{ gap: 2 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>Picked: {colourName(customHex)}</span>
                    <span className="small">{customHex}</span>
                  </span>
                  <button className="btn link" onClick={() => setCustomHex(null)}>Clear</button>
                </div>
                <button className="btn outline" onClick={open}>Mix this colour</button>
              </div>
            )}
          </div>

          <div className="col">
            <button className="card row" style={{ cursor: 'pointer', textAlign: 'left', color: 'inherit' }} onClick={() => go('wheel')}>
              <span className="wheel-dot" aria-hidden="true" />
              <span className="grow stack" style={{ gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>Colour wheel</span>
                <span className="small">See which of these colours suit each other</span>
              </span>
              <Icon name="chevron" />
            </button>
            <div className="stack" style={{ gap: 4 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontSize: 16, fontWeight: 600 }}>Paint to mix</span>
                <span className="small">Share of picture · full batch</span>
              </div>
              <div>
                {palette.map((c, i) => {
                  const on = i === selectedColour && !customHex;
                  return (
                    <button
                      key={i}
                      className="list-row"
                      style={{ background: on ? 'var(--accent-soft)' : undefined }}
                      aria-pressed={on}
                      onClick={() => { selectColour(i); open(); }}
                    >
                      <span style={{ width: 44, height: 44, borderRadius: 10, background: c.hex, border: '1px solid var(--line)', flex: 'none' }} />
                      <span className="grow stack" style={{ gap: 6 }}>
                        <span className="row" style={{ justifyContent: 'space-between', fontSize: 14, fontWeight: 600 }}>
                          <span>{i + 1} · {colourName(c.hex)}</span>
                          <span>{formatMl(total * c.coverage)} ml</span>
                        </span>
                        <span className="row" style={{ gap: 8 }}>
                          <span className="bar"><span style={{ width: `${Math.max(2, c.coverage * 100)}%` }} /></span>
                          <span className="small" style={{ width: 36, textAlign: 'right' }}>{Math.round(c.coverage * 100)}%</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="note">
              <span>
                Amounts are for a {s.shape}, {s.shape === 'circle' ? `${s.widthCm} cm across` : s.shape === 'square' ? `${s.widthCm} × ${s.widthCm} cm` : `${s.widthCm} × ${s.heightCm} cm`}, {s.coats} {s.coats === 1 ? 'coat' : 'coats'}, {['thin', 'normal', 'thick'][s.thickness]} paint, {s.sparePercent}% spare: <b>{formatMl(total)} ml in total</b>.
              </span>
            </div>
          </div>
        </div>
      </Page>
    </>
  );
}
