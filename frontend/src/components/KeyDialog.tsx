import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { Icon } from './Layout';
import { checkKey } from '../lib/api';
import { AI_STUDIO_URL, KEY_VIDEO_URL, cleanKey, looksLikeKey, maskKey } from '../lib/userKey';

type Status = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; msg: string } | { kind: 'error'; msg: string };

/** A small box where the visitor adds their own free Gemini key. */
export function KeyDialog() {
  const { userKey, setUserKey, closeKeyDialog } = useStore();
  const [value, setValue] = useState('');
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // Put focus in the box, and give it back to whatever opened it when the box closes.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  // Escape closes the box and Tab stays inside it. Listening on the whole page (not just the box)
  // means this still works when a button the focus was on gets disabled and focus drops to the page.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeKeyDialog();
        return;
      }
      if (e.key !== 'Tab' || !boxRef.current) return;
      const list = Array.from(boxRef.current.querySelectorAll<HTMLElement>('button, a[href], input')).filter(
        (el) => !el.hasAttribute('disabled')
      );
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (!boxRef.current.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [closeKeyDialog]);

  async function save() {
    const key = cleanKey(value);
    if (!looksLikeKey(key)) {
      setStatus({ kind: 'error', msg: 'That does not look like a Gemini key. Copy the whole key from Google AI Studio.' });
      return;
    }
    setStatus({ kind: 'busy' });
    try {
      await checkKey(key);
    } catch (e) {
      setStatus({ kind: 'error', msg: e instanceof Error ? e.message : 'Could not check the key.' });
      return;
    }
    const kept = setUserKey(key);
    setValue('');
    setStatus({
      kind: 'ok',
      msg: kept
        ? 'Key saved on this device. AI features are on.'
        : 'Key accepted, but your browser would not save it. It works until you close this page.'
    });
  }

  function remove() {
    setUserKey(null);
    setValue('');
    setStatus({ kind: 'ok', msg: 'Key removed from this device.' });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && closeKeyDialog()}>
      <div
        ref={boxRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="key-title"
      >
        <div className="row">
          <h2 id="key-title" className="grow" style={{ fontSize: 20, margin: 0 }}>Use your own free AI key</h2>
          <button className="icon-btn" aria-label="Close" onClick={closeKeyDialog}>
            <Icon name="close" />
          </button>
        </div>

        <p className="lead" style={{ margin: 0 }}>
          The AI reads photos of your paints and gives picture advice. It is optional: mixing, the wheel and everything else work without it. Google gives the key for free.
        </p>

        <div className="note">
          <b className="t">Your key is safe</b>
          <ul className="plain-list">
            <li>It is saved <b>only in this browser, on this device</b>. Only you know it.</li>
            <li>Mixwell never stores it on the server or writes it in any log. It is passed to Google only to answer your request.</li>
            <li>Never post it or send it to anyone. On a shared computer, press Remove when you finish.</li>
            <li>On Google's free plan, pictures you send may be used to improve Google's services. Do not send private photos.</li>
          </ul>
        </div>

        <div className="stack" style={{ gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>How to get a free key</span>
          <ol className="plain-list num">
            <li>Open Google AI Studio and sign in with a Google account.</li>
            <li>Press <b>Create API key</b>.</li>
            <li>Copy it and paste it below.</li>
          </ol>
          <div className="row wrap">
            <a className="btn outline linkbtn" href={AI_STUDIO_URL} target="_blank" rel="noopener noreferrer">Open Google AI Studio</a>
            <a className="btn outline linkbtn" href={KEY_VIDEO_URL} target="_blank" rel="noopener noreferrer">Watch how (YouTube)</a>
          </div>
        </div>

        <label className="field">
          {userKey ? `A key is saved (${maskKey(userKey)}). Paste a new one to replace it.` : 'Paste your key'}
          <span className="row" style={{ gap: 8 }}>
            <input
              ref={inputRef}
              className="input grow"
              type={show ? 'text' : 'password'}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (status.kind !== 'idle') setStatus({ kind: 'idle' });
              }}
              onKeyDown={(e) => e.key === 'Enter' && value && void save()}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="AIza…"
              aria-describedby="key-status"
            />
            <button className="btn outline" style={{ minHeight: 44, padding: '0 14px' }} onClick={() => setShow(!show)} aria-pressed={show}>
              {show ? 'Hide' : 'Show'}
            </button>
          </span>
        </label>

        <div id="key-status" role="status" aria-live="polite">
          {status.kind === 'busy' && <span className="small">Checking your key…</span>}
          {status.kind === 'ok' && <div className="note" style={{ background: 'var(--accent-soft)' }}>{status.msg}</div>}
          {status.kind === 'error' && <div className="error">{status.msg}</div>}
        </div>

        <div className="row wrap">
          <button className="btn grow" disabled={!value.trim() || status.kind === 'busy'} onClick={() => void save()}>
            Check and save
          </button>
          {userKey && (
            <button className="btn outline" onClick={remove}>Remove key</button>
          )}
        </div>
      </div>
    </div>
  );
}
