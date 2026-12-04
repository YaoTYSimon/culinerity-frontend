/**
 * Read-aloud with the browser's own speechSynthesis, on the device. Nothing is fetched by this code. Only voices the
 * browser reports as local (`localService`) are used, so a voice that streams from a server is never picked. Whether a
 * voice exists, and how it sounds, depends entirely on the device: the button is hidden when there is none.
 */

/** What a language tag asks of speechSynthesis: Chinese tags use the region the platforms name their voices by. */
export function voiceLangs(tag: string): string[] {
  const lower = tag.toLowerCase();
  if (lower === 'zh-hans') return ['zh-cn', 'zh'];
  if (lower === 'yue-hant' || lower === 'yue') return ['yue-hk', 'zh-hk', 'yue'];
  return [lower];
}

const norm = (s: string): string => s.toLowerCase().replace('_', '-');

/** The first local voice that matches the language: an exact tag first, then the same primary language. */
export function pickVoice(voices: readonly SpeechSynthesisVoice[], tag: string): SpeechSynthesisVoice | null {
  const local = voices.filter((v) => v.localService !== false);
  for (const want of voiceLangs(tag)) {
    const exact = local.find((v) => norm(v.lang) === want);
    if (exact) return exact;
  }
  for (const want of voiceLangs(tag)) {
    const primary = want.split('-')[0];
    // Chinese variants are not interchangeable with each other, so a primary-only match is for other languages.
    if (primary === 'zh' || primary === 'yue') continue;
    const same = local.find((v) => norm(v.lang).split('-')[0] === primary);
    if (same) return same;
  }
  return null;
}

/** True when this browser has speechSynthesis at all. */
export function speechSupported(): boolean {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  } catch {
    return false;
  }
}
