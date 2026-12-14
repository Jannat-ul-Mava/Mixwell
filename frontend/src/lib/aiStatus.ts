/** Why the AI features cannot be used right now, in plain words. Null means they can. */
export function aiUnavailableReason(
  backend: { online: boolean; ai: boolean } | null,
  hasOwnKey = false
): string | null {
  if (backend === null) return 'Checking the server…';
  if (!backend.online) return 'The Mixwell server is not running, so this needs it started. Everything else still works.';
  if (!backend.ai && !hasOwnKey) return 'No AI key yet. Tap the key button at the top of the page to add your own free key.';
  return null;
}
