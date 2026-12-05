import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeakButton } from '../ui/SpeakButton';
import { I18nProvider } from './I18nProvider';
import { pickVoice, voiceLangs } from './speech';

const voice = (lang: string, localService = true) => ({ lang, localService, name: lang, default: false, voiceURI: lang }) as SpeechSynthesisVoice;

describe('pickVoice', () => {
  it('prefers an exact tag, then the same primary language, and never a server voice', () => {
    expect(pickVoice([voice('vi-VN')], 'vi')?.lang).toBe('vi-VN');
    expect(pickVoice([voice('es-MX'), voice('es-ES')], 'es')?.lang).toBe('es-MX');
    expect(pickVoice([voice('el-GR', false)], 'el')).toBeNull();
    expect(pickVoice([voice('en-AU')], 'ur')).toBeNull();
  });

  it('maps Simplified Chinese and Cantonese to the regions platforms name their voices by', () => {
    expect(voiceLangs('zh-Hans')).toContain('zh-cn');
    expect(pickVoice([voice('zh_CN')], 'zh-Hans')?.lang).toBe('zh_CN');
    expect(pickVoice([voice('zh-HK')], 'yue-Hant')?.lang).toBe('zh-HK');
    expect(pickVoice([voice('zh-TW')], 'yue-Hant')).toBeNull();
  });
});

describe('SpeakButton', () => {
  const spoken: Array<{ text: string; lang: string }> = [];
  const synth = { voices: [] as SpeechSynthesisVoice[], speak: vi.fn(), cancel: vi.fn(), getVoices() { return this.voices; }, addEventListener: vi.fn(), removeEventListener: vi.fn() };

  beforeEach(() => {
    spoken.length = 0;
    synth.voices = [];
    synth.speak = vi.fn((u: { text: string; lang: string }) => spoken.push({ text: u.text, lang: u.lang }));
    synth.cancel = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; lang = ''; voice: unknown; onend: unknown; onerror: unknown; constructor(t: string) { this.text = t; } });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    // @ts-expect-error remove the mock
    delete window.speechSynthesis;
  });

  const ui = (lang: 'en' | 'vi') => <I18nProvider store={{ load: () => lang, save: () => {} }}><SpeakButton text="Hello there" /></I18nProvider>;

  it('is hidden when the language has no voice on the device', () => {
    synth.voices = [voice('en-AU')];
    render(ui('vi'));
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is hidden when the browser has no speech support at all', () => {
    // @ts-expect-error remove the mock
    delete window.speechSynthesis;
    render(ui('en'));
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('speaks the text with the matching voice and stops on a second press', () => {
    synth.voices = [voice('vi-VN'), voice('en-AU')];
    render(ui('vi'));
    const button = screen.getByRole('button', { name: 'Đọc to' });
    fireEvent.click(button);
    expect(spoken).toEqual([{ text: 'Hello there', lang: 'vi-VN' }]);
    fireEvent.click(button);
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('announces one state only: the name changes to Stop reading, with no aria-pressed on top', () => {
    synth.voices = [voice('en-AU')];
    render(ui('en'));
    const button = screen.getByRole('button', { name: 'Read aloud' });
    expect(button).not.toHaveAttribute('aria-pressed');
    fireEvent.click(button);
    expect(screen.getByRole('button', { name: 'Stop reading' })).not.toHaveAttribute('aria-pressed');
    fireEvent.click(screen.getByRole('button', { name: 'Stop reading' }));
    expect(screen.getByRole('button', { name: 'Read aloud' })).toBeInTheDocument();
  });

  it('shows up when voices arrive late', () => {
    render(ui('en'));
    expect(screen.queryByRole('button')).toBeNull();
    synth.voices = [voice('en-AU')];
    const handler = synth.addEventListener.mock.calls.find((c) => c[0] === 'voiceschanged')?.[1] as () => void;
    act(() => handler());
    expect(screen.getByRole('button', { name: 'Read aloud' })).toBeInTheDocument();
  });
});
