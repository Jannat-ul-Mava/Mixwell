import { useRef, useState } from 'react';
import { Icon, Page, TopBar } from '../components/Layout';
import { useStore } from '../store';

export function Reference() {
  const { image, setImageFile, useSampleImage, go, paints, userKey, openKeyDialog } = useStore();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      await setImageFile(file);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open that image.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar />
      <Page
        step={1}
        label="Step 1 of 5 · Reference"
        title="What are you painting?"
        footer={
          <>
            <button className="btn" disabled={!image} onClick={() => go('paints')}>
              Continue
            </button>
            <span className="small" style={{ textAlign: 'center' }}>
              Your pictures are read on your device and are not uploaded anywhere.
            </span>
          </>
        }
      >
        <p className="lead">
          Add the picture you want to copy. Mixwell finds its colours and tells you how to mix each one from your own paints.
        </p>

        <div className="split"><div className="col">
        {image ? (
          <div className="pic">
            <img src={image.url} alt="Your reference picture" style={{ cursor: 'default' }} />
          </div>
        ) : (
          <div
            className="card"
            style={{ minHeight: 190, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'var(--muted)', fontSize: 14, borderStyle: 'dashed' }}
          >
            No picture yet. Take a photo or choose one from your device.
          </div>
        )}

        {error && <div className="error" role="alert">{error}</div>}

        <div className="row">
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
          <button className="btn secondary grow" onClick={() => cameraRef.current?.click()} disabled={busy}>
            <Icon name="camera" /> Take photo
          </button>
          <button className="btn secondary grow" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Icon name="image" /> Choose image
          </button>
        </div>

        {!image && (
          <button className="btn link" onClick={useSampleImage}>
            Or try it with an example picture
          </button>
        )}

        </div><div className="col">
        <button className="card row" style={{ cursor: 'pointer', textAlign: 'left', color: 'inherit' }} onClick={() => go('paints')}>
          <span className="row" style={{ gap: 0 }} aria-hidden="true">
            {paints.length === 0 && (
              <span style={{ width: 18, height: 34, borderRadius: 5, border: '1.5px dashed var(--muted)' }} />
            )}
            {paints.slice(0, 3).map((p, i) => (
              <span key={p.id} style={{ width: 18, height: 34, borderRadius: 5, background: p.sampledHex ?? p.hex, border: '1px solid var(--line)', marginLeft: i ? -4 : 0 }} />
            ))}
          </span>
          <span className="grow stack" style={{ gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Your paints</span>
            <span className="small">{paints.length === 0 ? 'None added yet · tap to add your paints' : `${paints.length} ${paints.length === 1 ? 'paint' : 'paints'} · tap to check or edit`}</span>
          </span>
          <Icon name="chevron" />
        </button>
        <button className="card row" style={{ cursor: 'pointer', textAlign: 'left', color: 'inherit' }} onClick={() => go('wheel')}>
          <span className="wheel-dot" aria-hidden="true" />
          <span className="grow stack" style={{ gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Colour wheel</span>
            <span className="small">See which colours go well together</span>
          </span>
          <Icon name="chevron" />
        </button>
        <button className="card row" style={{ cursor: 'pointer', textAlign: 'left', color: 'inherit' }} onClick={openKeyDialog}>
          <span className="key-badge" aria-hidden="true"><Icon name="key" /></span>
          <span className="grow stack" style={{ gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>{userKey ? 'Your AI key is added' : 'Add your free AI key'}</span>
            <span className="small">{userKey ? 'Tap to check or remove it' : 'Optional. Lets Mixwell read your paint photos'}</span>
          </span>
          <Icon name="chevron" />
        </button>
        </div></div>
      </Page>
    </>
  );
}
