import type { ReactNode } from 'react';
import { useStore, type Screen } from '../store';
import { GROUND_COLOURS, groundName } from '../lib/grounds';

export function Icon({ name }: { name: 'back' | 'help' | 'camera' | 'image' | 'plus' | 'chevron' | 'down' | 'eyedropper' | 'key' | 'close' }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true
  };
  switch (name) {
    case 'back':
      return <svg {...common}><path d="M15 6l-6 6 6 6" /></svg>;
    case 'help':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" />
          <circle cx="12" cy="17" r="0.6" fill="currentColor" />
        </svg>
      );
    case 'camera':
      return <svg {...common}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
    case 'image':
      return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-8 9" /></svg>;
    case 'plus':
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case 'chevron':
      return <svg {...common}><path d="M9 6l6 6-6 6" /></svg>;
    case 'down':
      return <svg {...common}><path d="M6 9l6 6 6-6" /></svg>;
    case 'key':
      return <svg {...common}><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3M14 9l2 2" /></svg>;
    case 'close':
      return <svg {...common}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case 'eyedropper':
      return (
        <svg {...common}>
          <path d="m2 22 1-1h3l9-9" />
          <path d="M3 21v-3l9-9" />
          <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
        </svg>
      );
  }
}

export function TopBar({ back, title }: { back?: Screen; title?: string }) {
  const { go, goBack, screen, userKey, openKeyDialog } = useStore();
  return (
    <header className="topbar">
      {back && (
        <button className="icon-btn" aria-label="Go back" onClick={() => goBack(back)}>
          <Icon name="back" />
        </button>
      )}
      <span className="brand">{title ?? 'Mixwell'}</span>
      <button
        className={'icon-btn ring spacer key-btn' + (userKey ? ' has-key' : '')}
        aria-label={userKey ? 'AI key added. Open key settings' : 'Add your AI key'}
        title={userKey ? 'AI key added' : 'Add your free AI key'}
        onClick={openKeyDialog}
      >
        <Icon name="key" />
      </button>
      {screen !== 'glossary' && (
        <button className="icon-btn ring" aria-label="Open glossary" onClick={() => go('glossary')}>
          <Icon name="help" />
        </button>
      )}
    </header>
  );
}

export function Progress({ step, total = 5 }: { step: number; total?: number }) {
  return (
    <div className="progress" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < step ? 'on' : ''} />
      ))}
    </div>
  );
}

export function Page({
  step,
  label,
  title,
  children,
  footer,
  narrow
}: {
  step?: number;
  label?: string;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Keep this screen in a single centred column, even on a wide display. */
  narrow?: boolean;
}) {
  return (
    <main className={'page' + (narrow ? ' narrow' : '')}>
      {step !== undefined && (
        <div className="stack" style={{ gap: 10 }}>
          <Progress step={step} />
          <div className="eyebrow">{label}</div>
        </div>
      )}
      <h1>{title}</h1>
      {children}
      {footer && <div className="footer">{footer}</div>}
    </main>
  );
}

export function GroundPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const current = value.toUpperCase();
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="swatch-grid" role="group" aria-label="Canvas colour">
        {GROUND_COLOURS.map((g) => (
          <button
            key={g.hex}
            type="button"
            className={'swatch-btn' + (g.hex === current ? ' on' : '')}
            style={{ background: g.hex }}
            title={g.name}
            aria-label={g.name}
            aria-pressed={g.hex === current}
            onClick={() => onChange(g.hex)}
          />
        ))}
      </div>
      <label className="row" style={{ gap: 10, minHeight: 44, cursor: 'pointer' }}>
        <input
          type="color"
          value={current.toLowerCase()}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label="Pick any other canvas colour"
          style={{ width: 44, height: 44, padding: 2, border: '1px solid var(--line)', borderRadius: 10, background: 'var(--surface)', cursor: 'pointer' }}
        />
        <span className="stack" style={{ gap: 1 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>{groundName(current)}</span>
          <span className="small">{current} · tap the square to pick any other colour</span>
        </span>
      </label>
    </div>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className={'chip' + (o.value === value ? ' on' : '')}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
