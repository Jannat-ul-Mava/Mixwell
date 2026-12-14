import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Paint } from './lib/mixer';
import { DEFAULT_PEA_ML, type CanvasShape, type Units } from './lib/units';
import { extractPalette, type PaletteColour, type PixelImage } from './lib/palette';
import { measureTraits, type ImageTraits } from './lib/traits';
import type { MediumId } from './lib/medium';
import { getHealth } from './lib/api';
import { cleanKey, clearUserKey, getUserKey, saveUserKey } from './lib/userKey';

export type Screen =
  | 'reference'
  | 'paints'
  | 'canvas'
  | 'medium'
  | 'palette'
  | 'recipe'
  | 'calibrate'
  | 'glossary'
  | 'wheel';

interface Saved {
  paints: Paint[];
  units: Units;
  widthCm: number;
  heightCm: number;
  coats: number;
  thickness: 0 | 1 | 2;
  sparePercent: number;
  /** Colour of the canvas or paper, as a hex code. */
  groundHex: string;
  shape: CanvasShape;
  medium: MediumId | null;
}

const DEFAULTS: Saved = {
  paints: [],
  units: { peaMl: DEFAULT_PEA_ML },
  widthCm: 30,
  heightCm: 40,
  coats: 2,
  thickness: 1,
  sparePercent: 20,
  groundHex: '#FFFFFF',
  shape: 'rectangle',
  medium: null
};

// v2: the app now starts with no paints, so settings saved by the first version are not reused.
const KEY = 'mixwell.v2';

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Saved>) };
  } catch {
    return DEFAULTS;
  }
}

export interface RefImage {
  url: string;
  pixels: PixelImage;
}

interface Store extends Saved {
  screen: Screen;
  /** The screen the glossary or calibration was opened from, so Back goes there. */
  backTo: Screen | null;
  go: (s: Screen, opts?: { backTo?: Screen }) => void;
  goBack: (fallback: Screen) => void;
  set: (patch: Partial<Saved>) => void;
  image: RefImage | null;
  setImageFile: (file: File) => Promise<void>;
  useSampleImage: () => void;
  traits: ImageTraits | null;
  paletteSize: number;
  setPaletteSize: (n: number) => void;
  palette: PaletteColour[];
  selectedColour: number;
  selectColour: (i: number) => void;
  /** A colour tapped directly on the picture. */
  customHex: string | null;
  setCustomHex: (hex: string | null) => void;
  persistError: boolean;
  /** The visitor's own AI key, kept only in this browser. */
  userKey: string | null;
  /** Returns false if the browser would not save it. */
  setUserKey: (key: string | null) => boolean;
  keyDialogOpen: boolean;
  openKeyDialog: () => void;
  closeKeyDialog: () => void;
  /** Whether the backend is running and has an AI key. Null while checking. */
  backend: { online: boolean; ai: boolean } | null;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

async function fileToPixels(file: File): Promise<RefImage> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const max = 600;
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  return { url, pixels: { data, width: w, height: h } };
}

function samplePicture(): RefImage {
  const w = 320;
  const h = 240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#E8A874');
  sky.addColorStop(1, '#F6D9A6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#F7E3B5';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.42, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5A4A6B';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.7);
  ctx.lineTo(w * 0.18, h * 0.42);
  ctx.lineTo(w * 0.32, h * 0.6);
  ctx.lineTo(w * 0.55, h * 0.3);
  ctx.lineTo(w * 0.74, h * 0.58);
  ctx.lineTo(w * 0.88, h * 0.45);
  ctx.lineTo(w, h * 0.64);
  ctx.lineTo(w, h * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3E6A8A';
  ctx.fillRect(0, h * 0.68, w, h * 0.32);
  ctx.fillStyle = '#8A6A7E';
  ctx.fillRect(w * 0.2, h * 0.76, w * 0.4, h * 0.07);
  ctx.fillStyle = '#2B2A38';
  ctx.fillRect(0, h * 0.94, w, h * 0.06);
  const data = ctx.getImageData(0, 0, w, h).data;
  return { url: canvas.toDataURL('image/png'), pixels: { data, width: w, height: h } };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(load);
  const [persistError, setPersistError] = useState(false);
  const [screen, setScreen] = useState<Screen>('reference');
  const [backTo, setBackTo] = useState<Screen | null>(null);
  const [image, setImage] = useState<RefImage | null>(null);
  const [paletteSize, setPaletteSize] = useState(6);
  const [selectedColour, setSelectedColour] = useState(0);
  const [customHex, setCustomHex] = useState<string | null>(null);
  const [userKey, setUserKeyState] = useState<string | null>(getUserKey);
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);
  const [backend, setBackend] = useState<{ online: boolean; ai: boolean } | null>(null);
  useEffect(() => {
    let alive = true;
    void getHealth().then((h) => alive && setBackend(h));
    return () => {
      alive = false;
    };
  }, []);
  const lastUrl = useRef<string | null>(null);
  const screenRef = useRef<Screen>('reference');
  screenRef.current = screen;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
      setPersistError(false);
    } catch {
      setPersistError(true);
    }
  }, [saved]);

  const setImageSafe = useCallback((next: RefImage) => {
    if (lastUrl.current?.startsWith('blob:')) URL.revokeObjectURL(lastUrl.current);
    lastUrl.current = next.url;
    setImage(next);
    setSelectedColour(0);
    setCustomHex(null);
  }, []);

  const palette = useMemo(
    () => (image ? extractPalette(image.pixels, paletteSize) : []),
    [image, paletteSize]
  );
  const traits = useMemo(() => (image ? measureTraits(image.pixels) : null), [image]);

  const store: Store = {
    ...saved,
    screen,
    backTo,
    go: (s, opts) => {
      // Remember where an extra page (glossary, calibration, colour wheel) was opened from, so
      // its back button returns there. Any other move forgets it, so it can never point somewhere stale.
      if (opts?.backTo) setBackTo(opts.backTo);
      else if (s === 'glossary' || s === 'calibrate' || s === 'wheel') setBackTo(screenRef.current);
      else setBackTo(null);
      setScreen(s);
      window.scrollTo(0, 0);
    },
    goBack: (fallback) => {
      const target = backTo ?? fallback;
      setBackTo(null);
      setScreen(target);
      window.scrollTo(0, 0);
    },
    set: (patch) => setSaved((p) => ({ ...p, ...patch })),
    image,
    setImageFile: async (file) => {
      if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
      if (file.size > 25 * 1024 * 1024) throw new Error('That image is too large. Please use one under 25 MB.');
      setImageSafe(await fileToPixels(file));
    },
    useSampleImage: () => setImageSafe(samplePicture()),
    traits,
    paletteSize,
    setPaletteSize: (n) => {
      setPaletteSize(n);
      setSelectedColour(0);
      setCustomHex(null);
    },
    palette,
    selectedColour,
    selectColour: (i) => {
      setSelectedColour(i);
      setCustomHex(null);
    },
    customHex,
    setCustomHex,
    persistError,
    userKey,
    setUserKey: (key) => {
      if (!key) {
        clearUserKey();
        setUserKeyState(null);
        return true;
      }
      const saved = saveUserKey(key);
      // Even if the browser would not save it, use it for this visit.
      setUserKeyState(cleanKey(key));
      return saved;
    },
    keyDialogOpen,
    openKeyDialog: () => setKeyDialogOpen(true),
    closeKeyDialog: () => setKeyDialogOpen(false),
    backend
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
