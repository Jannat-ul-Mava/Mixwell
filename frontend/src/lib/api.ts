import type { Paint, PaintForm, PaintRole } from './mixer';
import type { PixelImage } from './palette';
import type { ImageTraits } from './traits';
import type { MediumId } from './medium';
import { getUserKey } from './userKey';

export interface Advice {
  summary: string;
  tips: string[];
  watch_out: string[];
}

interface ScannedPaint {
  name: string;
  hex: string;
  form: PaintForm;
  role: PaintRole;
  needs_check: boolean;
  matched: boolean;
}

export class ApiError extends Error {}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: unknown };
    if (typeof body.detail === 'string') return body.detail;
  } catch {
    /* not JSON */
  }
  return `The server returned an error (${res.status}).`;
}

function keyHeader(key?: string | null): Record<string, string> {
  const k = key ?? getUserKey();
  return k ? { 'X-Gemini-Key': k } : {};
}

async function post<T>(path: string, form: FormData): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method: 'POST', body: form, headers: keyHeader() });
  } catch {
    throw new ApiError('Could not reach the Mixwell server. Check that it is running.');
  }
  if (!res.ok) throw new ApiError(await readError(res));
  return (await res.json()) as T;
}

/** Is the backend running, and does it have an AI key? */
export async function getHealth(): Promise<{ online: boolean; ai: boolean }> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return { online: false, ai: false };
    const body = (await res.json()) as { ai?: boolean };
    return { online: true, ai: body.ai === true };
  } catch {
    return { online: false, ai: false };
  }
}

/** Asks Google, through the server, whether a key is accepted. Throws with a plain-words reason if not. */
export async function checkKey(key: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch('/api/key/check', { method: 'POST', headers: keyHeader(key) });
  } catch {
    throw new ApiError('Could not reach the Mixwell server. Check that it is running.');
  }
  if (!res.ok) throw new ApiError(await readError(res));
}

export async function scanKit(photo: Blob): Promise<Paint[]> {
  const form = new FormData();
  form.append('image', photo, 'kit.jpg');
  const out = await post<{ paints: ScannedPaint[] }>('/api/kit/scan', form);
  const stamp = Date.now();
  return out.paints.map((p, i) => ({
    id: `scan-${stamp}-${i}`,
    name: p.name,
    hex: p.hex,
    form: p.form,
    role: p.role,
    needsCheck: p.needs_check
  }));
}

export async function askAdvice(image: PixelImage, medium: MediumId, t: ImageTraits): Promise<Advice> {
  const blob = await pixelsToBlob(image);
  const form = new FormData();
  form.append('image', blob, 'reference.jpg');
  form.append('medium', medium);
  form.append('flat', String(t.flat));
  form.append('soft', String(t.soft));
  form.append('edges', String(t.edges));
  return post<Advice>('/api/advice', form);
}

export function pixelsToBlob(img: PixelImage): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new ApiError('Canvas is not available in this browser.'));
  ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ApiError('Could not prepare the picture.'))), 'image/jpeg', 0.88)
  );
}
