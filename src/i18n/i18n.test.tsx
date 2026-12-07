import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CRAVING_TYPES, FILTER_GROUPS, LANGUAGES, en, type LangCode } from '@culinerity/core';
import { Header } from '../ui/Header';
import { DraftNote } from './LanguageSwitcher';
import { GROUPS } from '../ui/Menu';
import { Welcome } from '../ui/Welcome';
import { Dock, DOCK_ITEMS } from '../ui/Dock';
import { I18nProvider, keyOf, useT } from './I18nProvider';
import { LANG_KEY, LocalLanguageStore, type LanguageStore } from './languageStore';

const memory = (initial: LangCode | null = null): LanguageStore & { saved: LangCode | null } => ({
  saved: initial,
  load() { return this.saved; },
  save(c) { this.saved = c; },
});

function Probe() {
  const t = useT();
  return <p>{t('welcome.find')}</p>;
}

beforeEach(() => {
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
});
afterEach(() => localStorage.clear());

describe('provider', () => {
  it('reads as English with no provider', () => {
    render(<Probe />);
    expect(screen.getByText('Find my number')).toBeInTheDocument();
  });

  it('starts from the browser language when nothing is saved, and saves nothing until the person chooses', () => {
    const store = memory();
    render(<I18nProvider store={store} browserLanguages={['vi-VN']}><Probe /></I18nProvider>);
    expect(screen.getByText('Tìm con số của tôi')).toBeInTheDocument();
    expect(store.saved).toBeNull();
    expect(document.documentElement.lang).toBe('vi');
  });

  it('a saved choice wins over the browser', () => {
    render(<I18nProvider store={memory('zh-Hans')} browserLanguages={['vi']}><Probe /></I18nProvider>);
    expect(screen.getByText('测一测我的数字')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('zh-Hans');
  });

  it('the local store survives blocked storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const store = new LocalLanguageStore();
    expect(store.load()).toBeNull();
    expect(() => store.save('ar')).not.toThrow();
    spy.mockRestore();
    set.mockRestore();
  });

  it('the local store keeps a valid code and ignores junk', () => {
    const store = new LocalLanguageStore();
    store.save('el');
    expect(localStorage.getItem(LANG_KEY)).toBe('el');
    expect(store.load()).toBe('el');
    localStorage.setItem(LANG_KEY, 'klingon');
    expect(store.load()).toBeNull();
  });
});

describe('right to left', () => {
  it('Arabic sets dir=rtl and lang=ar on <html>; changing back restores ltr', () => {
    render(<I18nProvider store={memory()} browserLanguages={['ar']}><Header view="swaps" onNavigate={() => {}} /></I18nProvider>);
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    fireEvent.click(screen.getByRole('button', { name: /العربية/ }));
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('every other language is left to right', () => {
    for (const code of ['zh-Hans', 'vi', 'pa', 'el', 'hi', 'yue'] as const) {
      const { unmount } = render(<I18nProvider store={memory(code)}><Probe /></I18nProvider>);
      expect(document.documentElement.dir, code).toBe('ltr');
      unmount();
    }
  });

  it('each language is named in its own script, with its own lang and dir on the pill', () => {
    render(<I18nProvider store={memory()}><Header view="swaps" onNavigate={() => {}} /></I18nProvider>);
    fireEvent.click(screen.getByRole('button', { name: /Language: English/ }));
    const arabic = screen.getByRole('button', { name: 'العربية' });
    expect(arabic).toHaveAttribute('lang', 'ar');
    expect(arabic).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('button', { name: '简体中文' })).toHaveAttribute('lang', 'zh-Hans');
  });
});

describe('switcher', () => {
  it('is on the header, changes every screen text, saves the choice and shows the draft line', () => {
    const store = memory();
    render(
      <I18nProvider store={store} browserLanguages={['en']}>
        <Header view="swaps" onNavigate={() => {}} />
        <Welcome onFindNumber={() => {}} onSkip={() => {}} onFood={() => {}} />
        <Dock current="swaps" onNavigate={() => {}} />
      </I18nProvider>,
    );
    expect(screen.queryByRole('note')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Language: English/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    expect(store.saved).toBe('vi');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Chuyện ăn uống đang đè nặng bạn đến đâu?');
    expect(within(screen.getByRole('navigation', { name: 'Chính' })).getAllByRole('button')[1]).toHaveAccessibleName('Gần đây');
    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('Bản nháp, chưa có người bản ngữ kiểm tra');
    expect(note).toHaveTextContent('Draft, not yet checked by a speaker');
  });

  it('shows the draft line for every language but English', () => {
    const codes: LangCode[] = ['zh-Hans', 'vi', 'ar', 'pa', 'el', 'hi', 'yue'];
    for (const code of codes) {
      const { unmount } = render(<I18nProvider store={memory(code)}><Header view="swaps" onNavigate={() => {}} /></I18nProvider>);
      expect(screen.getByRole('note'), code).toBeInTheDocument();
      unmount();
    }
  });

  it('no language currently shows "Checked by a speaker"', () => {
    for (const l of LANGUAGES.filter((l) => l.code !== 'en')) {
      const { unmount } = render(<I18nProvider store={memory(l.code)}><DraftNote /></I18nProvider>);
      expect(screen.getByRole('note'), l.code).toHaveTextContent('Draft, not yet checked by a speaker');
      expect(screen.getByRole('note'), l.code).not.toHaveTextContent('Checked by a speaker');
      unmount();
    }
  });

  it('switches to "Checked by a speaker on DATE" only when both a role and a date are set', () => {
    const viet = LANGUAGES.find((l) => l.code === 'vi')!;
    const original = { reviewed: viet.reviewed, reviewedBy: viet.reviewedBy, reviewedOn: viet.reviewedOn };
    const show = () => {
      const { unmount } = render(<I18nProvider store={memory('vi')}><DraftNote /></I18nProvider>);
      const text = screen.getByRole('note').textContent;
      unmount();
      return text;
    };
    try {
      viet.reviewedBy = 'community translator';
      expect(show()).toContain('Draft, not yet checked');
      viet.reviewedBy = undefined;
      viet.reviewedOn = '2027-01-15';
      expect(show()).toContain('Draft, not yet checked');
      viet.reviewedBy = 'community translator';
      expect(show()).toContain('Draft, not yet checked'); // not marked reviewed
      viet.reviewed = true;
      expect(show()).toBe('Checked by a speaker on 2027-01-15');
    } finally {
      Object.assign(viet, original);
    }
  });

  it('closes on Escape and returns focus to the pill', () => {
    render(<I18nProvider store={memory()}><Header view="swaps" onNavigate={() => {}} /></I18nProvider>);
    const pill = screen.getByRole('button', { name: /Language: English/ });
    fireEvent.click(pill);
    expect(pill).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(screen.getByRole('group', { name: 'Choose a language' }), { key: 'Escape' });
    expect(pill).toHaveAttribute('aria-expanded', 'false');
    expect(pill).toHaveFocus();
  });
});

describe('keys used by id exist in English', () => {
  it('menu groups, destinations, craving types, filters and dock', () => {
    const keys = [
      ...GROUPS.map((g) => keyOf('group', g.id)),
      'group.colours',
      ...GROUPS.flatMap((g) => g.items.map((i) => keyOf('dest', i.to))),
      ...CRAVING_TYPES.map((c) => keyOf('swaps.type', c.id)),
      ...FILTER_GROUPS.flatMap((g) => [keyOf('filter', g.id), ...g.options.map((o) => keyOf(g.id === 'price' ? 'price.group' : `filter.${g.id}`, o.value))]),
      ...DOCK_ITEMS.map((d) => d.labelKey),
      ...['Critical', 'Struggling', 'Strained', 'Steady', 'Secure'].map((b) => keyOf('band', b)),
      ...['cheapest', 'balanced', 'healthiest'].flatMap((n) => ['title', 'reason', 'button'].map((p) => keyOf('number', `${n}.${p}`))),
      ...['market', 'grocer', 'social-supermarket', 'community-meal', 'food-relief', 'co-op', 'takeaway', 'cafe-restaurant'].map((k) => keyOf('place.kind', k)),
      ...['fresh', 'packaged', 'meals'].map((k) => keyOf('place.fit', k)),
      ...['open', 'referral', 'membership'].map((k) => keyOf('place.access', k)),
    ];
    for (const k of keys) expect(k in en, k).toBe(true);
  });
});

describe('no request leaves the device', () => {
  it('switching through every language fetches nothing, opens no connection and adds no remote font or stylesheet', async () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error('network')));
    vi.stubGlobal('fetch', fetchSpy);
    const open = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const WS = vi.fn();
    vi.stubGlobal('WebSocket', WS);

    render(
      <I18nProvider store={memory()}>
        <Header view="swaps" onNavigate={() => {}} />
        <Welcome onFindNumber={() => {}} onSkip={() => {}} onFood={() => {}} />
      </I18nProvider>,
    );
    for (const name of ['简体中文', 'Tiếng Việt', 'العربية', 'ਪੰਜਾਬੀ', 'Ελληνικά', 'हिन्दी', '粵語（繁體）', 'English']) {
      fireEvent.click(screen.getByRole('button', { name: /^(Language|语言|Ngôn ngữ|اللغة|ਭਾਸ਼ਾ|Γλώσσα|भाषा|語言)/ }));
      await act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(WS).not.toHaveBeenCalled();
    expect(document.querySelectorAll('link[href^="http"], script[src^="http"], link[href*="fonts.g"]')).toHaveLength(0);
    vi.unstubAllGlobals();
    open.mockRestore();
  });

  it('the i18n source and the stylesheet name no remote host', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const dirs = ['packages/core/src/i18n', 'src/i18n'];
    const files = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f)).map((f) => `${d}/${f}`));
    for (const f of [...files, 'src/index.css']) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).not.toMatch(/https?:\/\//);
      expect(text, f).not.toMatch(/fonts\.(googleapis|gstatic)/);
      expect(text, f).not.toMatch(/@import\s+url/);
    }
  });
});
