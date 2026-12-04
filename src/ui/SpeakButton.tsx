import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { pickVoice, speechSupported } from '../i18n/speech';

function useVoice(tag: string): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (!speechSupported()) {
      setVoice(null);
      return;
    }
    const synth = window.speechSynthesis;
    const update = () => setVoice(pickVoice(synth.getVoices(), tag));
    update();
    // Voices often arrive after the first call.
    synth.addEventListener?.('voiceschanged', update);
    return () => synth.removeEventListener?.('voiceschanged', update);
  }, [tag]);
  return voice;
}

const Speaker = ({ playing }: { playing: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
    {playing ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M16 9.5a4 4 0 0 1 0 5M18.8 7a7.5 7.5 0 0 1 0 10" />}
  </svg>
);

/**
 * A round speaker button that reads `text` aloud with the device's own voice for the current language. It renders
 * nothing when the browser has no speech support or no local voice for the language. No audio leaves the device.
 */
export function SpeakButton({ text, className = '' }: { text: string; className?: string }) {
  const { language, t } = useI18n();
  const voice = useVoice(language.tag);
  const [playing, setPlaying] = useState(false);

  // Leaving the screen, or changing language or text, stops what is being read.
  useEffect(() => {
    return () => {
      if (speechSupported()) window.speechSynthesis.cancel();
    };
  }, [text, language.tag]);
  useEffect(() => setPlaying(false), [text, language.tag]);

  if (!voice || text.trim() === '') return null;

  const toggle = () => {
    const synth = window.speechSynthesis;
    if (playing) {
      synth.cancel();
      setPlaying(false);
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.onend = () => setPlaying(false);
    u.onerror = () => setPlaying(false);
    setPlaying(true);
    synth.speak(u);
  };

  return (
    <button
      type="button"
      aria-pressed={playing}
      aria-label={t(playing ? 'speak.stop' : 'speak.read')}
      onClick={toggle}
      className={`focus-ring motion-colors inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink ${className}`}
    >
      <Speaker playing={playing} />
    </button>
  );
}
