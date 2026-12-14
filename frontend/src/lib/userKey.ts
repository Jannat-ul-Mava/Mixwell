/**
 * The visitor's own Gemini key. It lives only in this browser (localStorage) and is sent to the
 * Mixwell server with each AI request, so the server can pass it on to Google. It is never put in a URL.
 */
const STORAGE = 'mixwell.aikey';

/** Where to get a key, and a video that shows how. Change these two lines to point at a different video. */
export const AI_STUDIO_URL = 'https://aistudio.google.com/apikey';
export const KEY_VIDEO_URL = 'https://www.youtube.com/results?search_query=how+to+get+free+gemini+api+key+google+ai+studio';

/** Tidy what was pasted: remove spaces, line breaks and quote marks around it. */
export function cleanKey(value: string): string {
  return value.replace(/\s+/g, '').replace(/^["'`]+|["'`]+$/g, '');
}

/**
 * Keys are one unbroken piece of letters, digits and a few symbols ("-", "_", "."). Older Google keys
 * start with "AIza" and are 39 characters. Newer ones can be longer and contain dots, so this only
 * rejects things that cannot be a key. Google decides whether it is really valid.
 */
export function looksLikeKey(value: string): boolean {
  return /^[A-Za-z0-9_.~-]{20,200}$/.test(cleanKey(value));
}

export function getUserKey(): string | null {
  try {
    const v = localStorage.getItem(STORAGE);
    return v && looksLikeKey(v) ? v : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to save it (private window, blocked storage). */
export function saveUserKey(value: string): boolean {
  try {
    localStorage.setItem(STORAGE, cleanKey(value));
    return true;
  } catch {
    return false;
  }
}

export function clearUserKey(): void {
  try {
    localStorage.removeItem(STORAGE);
  } catch {
    /* nothing to clear */
  }
}

/** "AIza…Q6Q": enough to recognise your key, not enough to use it. */
export function maskKey(value: string): string {
  return value.length <= 10 ? '••••' : `${value.slice(0, 4)}…${value.slice(-3)}`;
}
