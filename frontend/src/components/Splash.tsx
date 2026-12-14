import { useEffect, useState, type KeyboardEvent } from 'react';

const SHOW_MS = 2400;
const SHOW_MS_REDUCED = 1200;
const FADE_MS = 350;

/** A short welcome screen. It moves on by itself, and a tap or key press skips it. */
export function Splash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const t = window.setTimeout(() => setLeaving(true), reduced ? SHOW_MS_REDUCED : SHOW_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(onDone, FADE_MS);
    return () => window.clearTimeout(t);
  }, [leaving, onDone]);

  const skip = () => setLeaving(true);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      skip();
    }
  };

  return (
    <div
      className={'splash' + (leaving ? ' leaving' : '')}
      role="button"
      tabIndex={0}
      aria-label="Welcome to Mixwell. Press to continue."
      onClick={skip}
      onKeyDown={onKey}
      ref={(el) => el?.focus()}
    >
      <span className="wheel-dot splash-wheel" aria-hidden="true" />
      <span className="splash-title">Mixwell</span>
      <span className="splash-tag">Mix the colour you see</span>
      <span className="splash-skip">Tap to continue</span>
    </div>
  );
}
