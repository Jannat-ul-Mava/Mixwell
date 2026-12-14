import { useRef, useState } from 'react';
import { Icon, Page, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { paintHex, type Paint, type PaintForm, type PaintRole } from '../lib/mixer';
import { sampleCentre } from '../lib/palette';
import { PAINT_LIST, findPaint, guessRole } from '../lib/paintList';
import { scanKit } from '../lib/api';
import { aiUnavailableReason } from '../lib/aiStatus';

const FORMS: { label: string; value: PaintForm }[] = [
  { label: 'Tube', value: 'tube' },
  { label: 'Fluid / bottle', value: 'fluid' },
  { label: 'Pan', value: 'pan' },
  { label: 'Ink', value: 'ink' }
];

async function readSwatch(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const max = 300;
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s));
    const h = Math.max(1, Math.round(img.naturalHeight * s));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    ctx.drawImage(img, 0, 0, w, h);
    return sampleCentre({ data: ctx.getImageData(0, 0, w, h).data, width: w, height: h });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Paints() {
  const { paints, set, go, backend, userKey } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [found, setFound] = useState<Paint[] | null>(null);
  const kitRef = useRef<HTMLInputElement>(null);
  const aiOff = aiUnavailableReason(backend, !!userKey);
  const swatchRef = useRef<HTMLInputElement>(null);
  const swatchFor = useRef<string | null>(null);

  const toCheck = paints.filter((p) => p.needsCheck).length;
  const update = (id: string, patch: Partial<Paint>) =>
    set({ paints: paints.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const remove = (id: string) => {
    set({ paints: paints.filter((p) => p.id !== id) });
    setEditing(null);
  };

  async function onKit(file: File | undefined) {
    if (!file) return;
    setError(null);
    setFound(null);
    setScanning(true);
    try {
      const result = await scanKit(file);
      if (result.length === 0) setError('No paints were found in that photo. Try again with better light, with the labels facing the camera.');
      else setFound(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not scan that photo.');
    } finally {
      setScanning(false);
    }
  }

  function keepFound(mode: 'add' | 'replace') {
    if (!found) return;
    if (mode === 'replace') set({ paints: found });
    else {
      const have = new Set(paints.map((p) => p.name.toLowerCase()));
      set({ paints: [...paints, ...found.filter((p) => !have.has(p.name.toLowerCase()))] });
    }
    setFound(null);
  }

  async function onSwatch(file: File | undefined) {
    const id = swatchFor.current;
    if (!file || !id) return;
    setError(null);
    try {
      update(id, { sampledHex: await readSwatch(file) });
    } catch {
      setError('Could not read that photo. Try again with good light and the swatch in the middle of the frame.');
    }
  }

  return (
    <>
      <TopBar back="reference" />
      <Page
        step={2}
        label="Step 2 of 5 · Your paints"
        title="Which paints do you have?"
        footer={
          <>
            {paints.length < 2 && <span className="small" style={{ textAlign: 'center' }}>Add at least 2 paints to continue.</span>}
            <button className="btn" disabled={paints.length < 2} onClick={() => go('canvas')}>
              Continue
            </button>
          </>
        }
      >
        <div className="row">
          <input ref={kitRef} type="file" accept="image/*" hidden onChange={(e) => { void onKit(e.target.files?.[0]); e.target.value = ''; }} />
          <button className="btn secondary grow" disabled={aiOff !== null || scanning} onClick={() => kitRef.current?.click()}>
            {scanning ? <span className="spinner" style={{ borderColor: '#0002', borderTopColor: 'var(--ink)' }} aria-hidden="true" /> : <Icon name="camera" />}
            {scanning ? 'Reading…' : 'Scan kit or colour chart'}
          </button>
          <button className="btn secondary grow" onClick={() => setAdding(true)}>
            <Icon name="plus" /> Add by name
          </button>
        </div>
        <span className="small" style={{ marginTop: -8 }}>
          {aiOff ?? 'Photograph your paint set with the labels facing the camera. Mixwell reads the names and you check them.'}
        </span>

        {found && (
          <div className="card stack" style={{ gap: 12 }} role="status">
            <span style={{ fontSize: 15, fontWeight: 600 }}>Found {found.length} paints</span>
            <div className="row wrap" style={{ gap: 6 }}>
              {found.map((p) => (
                <span key={p.id} className="chip-static row" style={{ gap: 6, borderColor: p.needsCheck ? 'var(--warn-line)' : undefined, background: p.needsCheck ? 'var(--warn-bg)' : undefined }}>
                  <span className="dot" style={{ width: 14, height: 14, background: p.hex }} />
                  {p.name}
                </span>
              ))}
            </div>
            <span className="small">Names with a yellow background were hard to read. You can correct them after adding.</span>
            <div className="row">
              <button className="btn secondary grow" style={{ minHeight: 44 }} onClick={() => keepFound('add')}>Add to my paints</button>
              <button className="btn grow" style={{ minHeight: 44 }} onClick={() => keepFound('replace')}>Replace my paints</button>
            </div>
            <button className="btn link" onClick={() => setFound(null)}>Discard</button>
          </div>
        )}

        {adding && (
          <AddPaint
            onCancel={() => setAdding(false)}
            onAdd={(p) => {
              set({ paints: [...paints, p] });
              setAdding(false);
            }}
          />
        )}

        {paints.length === 0 && !adding && !found && (
          <div className="card stack" style={{ gap: 10, borderStyle: 'dashed', textAlign: 'center', alignItems: 'center', padding: 24 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>No paints yet</span>
            <span className="lead">Photograph your paint set, or a colour chart with names and hex codes, and Mixwell reads the paints. You can also add each paint by name or from a photo of a painted swatch.</span>
          </div>
        )}

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>{paints.length} {paints.length === 1 ? 'paint' : 'paints'}</span>
          {toCheck > 0 && <span style={{ fontSize: 13, color: 'var(--warn-ink)', fontWeight: 600 }}>{toCheck} to check</span>}
        </div>

        {error && <div className="error" role="alert">{error}</div>}
        <input
          ref={swatchRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => { void onSwatch(e.target.files?.[0]); e.target.value = ''; }}
        />

        <div className="stack paint-grid" style={{ gap: 8 }}>
          {paints.map((p) => {
            const open = editing === p.id;
            return (
              <div key={p.id} className="card" style={{ padding: 0, borderColor: p.needsCheck ? 'var(--warn-line)' : undefined, background: p.needsCheck ? 'var(--warn-bg)' : undefined }}>
                <button
                  className="row"
                  style={{ width: '100%', minHeight: 56, padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}
                  aria-expanded={open}
                  onClick={() => setEditing(open ? null : p.id)}
                >
                  <span className="dot" style={{ width: 30, height: 30, background: paintHex(p) }} />
                  <span className="grow stack" style={{ gap: 1 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</span>
                    <span className="small">
                      {p.sampledHex ? 'Colour from your swatch' : 'Colour from the tube label'}
                      {p.needsCheck ? ' · check name' : ''}
                    </span>
                  </span>
                  <Icon name={open ? 'down' : 'chevron'} />
                </button>
                {open && (
                  <div className="stack" style={{ padding: '4px 12px 14px', gap: 12 }}>
                    <label className="field">
                      Name
                      <input
                        value={p.name}
                        onChange={(e) => update(p.id, { name: e.target.value, needsCheck: false })}
                      />
                    </label>
                    <label className="field">
                      Colour
                      <input
                        type="color"
                        value={paintHex(p).toLowerCase()}
                        onChange={(e) => update(p.id, { sampledHex: e.target.value.toUpperCase() })}
                        style={{ padding: 4 }}
                      />
                    </label>
                    <div className="row wrap">
                      {FORMS.map((f) => (
                        <button
                          key={f.value}
                          className={'chip' + (p.form === f.value ? ' on' : '')}
                          aria-pressed={p.form === f.value}
                          onClick={() => update(p.id, { form: f.value })}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <div className="row">
                      <button
                        className="btn outline grow"
                        onClick={() => {
                          swatchFor.current = p.id;
                          swatchRef.current?.click();
                        }}
                      >
                        Photo of my swatch
                      </button>
                      {p.sampledHex && (
                        <button className="btn secondary" style={{ minHeight: 44 }} onClick={() => update(p.id, { sampledHex: undefined })}>
                          Use label colour
                        </button>
                      )}
                    </div>
                    <div className="row">
                      {p.needsCheck && (
                        <button className="btn secondary grow" style={{ minHeight: 44 }} onClick={() => update(p.id, { needsCheck: false })}>
                          Name is right
                        </button>
                      )}
                      <button className="btn secondary grow" style={{ minHeight: 44, color: 'var(--danger)' }} onClick={() => remove(p.id)}>
                        Remove paint
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {paints.length > 0 && (
          <button
            className="btn link"
            onClick={() => {
              if (window.confirm('Remove all your paints from the list?')) set({ paints: [] });
            }}
          >
            Remove all paints
          </button>
        )}

        <div className="note">
          <b className="t">Sample your real paint colours</b>
          Tube labels are only approximate. Paint a small swatch of each tube on white paper, photograph it with the swatch in the middle, and open the paint above to add it. Recipes then match your actual paint.
        </div>
      </Page>
    </>
  );
}

function AddPaint({ onAdd, onCancel }: { onAdd: (p: Paint) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [hex, setHex] = useState('#888888');
  const [touched, setTouched] = useState(false); // the user chose the colour themselves
  const [form, setForm] = useState<PaintForm>('tube');
  const [role, setRole] = useState<PaintRole>('colour');
  const [error, setError] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const known = findPaint(name);
  const valid = name.trim().length > 0;

  function onName(v: string) {
    setName(v);
    const hit = findPaint(v);
    if (hit && !touched) {
      setHex(hit.hex);
      setRole(hit.role);
    } else if (!hit) {
      setRole(guessRole(v));
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      setHex((await readSwatch(file)).toUpperCase());
      setTouched(true);
    } catch {
      setError('Could not read that photo. Try again with good light and the paint in the middle of the frame.');
    }
  }

  return (
    <form
      className="card stack"
      style={{ gap: 12 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onAdd({
          id: `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
          name: known?.name ?? name.trim(),
          hex: hex.toUpperCase(),
          form,
          role
        });
      }}
    >
      <label className="field">
        Paint name
        <input list="known-paints" value={name} onChange={(e) => onName(e.target.value)} placeholder="Start typing, for example Cadmium Red" autoFocus autoComplete="off" />
        <datalist id="known-paints">
          {PAINT_LIST.map((p) => <option key={p.name} value={p.name} />)}
        </datalist>
      </label>
      {known && !touched && <span className="small" style={{ marginTop: -6 }}>Colour filled in from the built-in list. For a more exact colour, use a photo of your own paint.</span>}

      <div className="row" style={{ alignItems: 'flex-end' }}>
        <label className="field grow">
          Colour
          <input type="color" value={hex.toLowerCase()} onChange={(e) => { setHex(e.target.value.toUpperCase()); setTouched(true); }} style={{ padding: 4 }} />
        </label>
        <input ref={photoRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" className="btn outline grow" style={{ minHeight: 48 }} onClick={() => photoRef.current?.click()}>
          <Icon name="camera" /> Colour from a photo
        </button>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <span className="small" style={{ marginTop: -6 }}>
        For the photo, paint a small patch on white paper, or put the paint in the middle of the frame. The middle of the picture is used.
      </span>

      <div className="row wrap">
        {FORMS.map((f) => (
          <button type="button" key={f.value} className={'chip' + (form === f.value ? ' on' : '')} aria-pressed={form === f.value} onClick={() => setForm(f.value)}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="row wrap">
        {([['colour', 'Colour'], ['white', 'White'], ['black', 'Black']] as [PaintRole, string][]).map(([v, l]) => (
          <button type="button" key={v} className={'chip' + (role === v ? ' on' : '')} aria-pressed={role === v} onClick={() => setRole(v)}>
            {l}
          </button>
        ))}
      </div>
      <div className="row">
        <button type="button" className="btn secondary grow" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn grow" disabled={!valid}>Add paint</button>
      </div>
    </form>
  );
}
