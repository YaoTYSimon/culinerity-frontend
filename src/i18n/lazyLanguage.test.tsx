import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { en, languageOf, type LangCode } from '@culinerity/core';
import { I18nProvider, useT, type Catalogues } from './I18nProvider';
import { DraftNote, LanguageSwitcher } from './LanguageSwitcher';

/** A catalogue loader whose requests finish only when the test says so. */
function manual() {
  const have = new Set<LangCode>(['en']);
  const asked: LangCode[] = [];
  const waiting = new Map<LangCode, { ok: () => void; fail: () => void }>();
  const catalogues: Catalogues = {
    isLoaded: (c) => have.has(c),
    load: (c) =>
      new Promise<void>((resolve, reject) => {
        asked.push(c);
        waiting.set(c, { ok: () => { have.add(c); resolve(); }, fail: () => reject(new Error('offline')) });
      }),
  };
  const finish = (c: LangCode, how: 'ok' | 'fail' = 'ok') => act(async () => { waiting.get(c)![how](); });
  return { catalogues, asked, finish };
}

const memory = (saved: LangCode | null) => {
  const state = { saved };
  return { state, store: { load: () => state.saved, save: (c: LangCode) => { state.saved = c; } } };
};

const Line = () => <p>{useT()('welcome.find')}</p>;
const vi_ = () => languageOf('vi').messages['welcome.find']!;

describe('the language file is fetched only when needed', () => {
  it('asks for nothing in English', () => {
    const m = manual();
    render(<I18nProvider store={memory('en').store} catalogues={m.catalogues}><Line /></I18nProvider>);
    expect(screen.getByText(en['welcome.find'])).toBeInTheDocument();
    expect(m.asked).toEqual([]);
  });

  it('a saved language shows nothing until its text has arrived, so English never flashes first', async () => {
    const m = manual();
    render(<I18nProvider store={memory('vi').store} catalogues={m.catalogues}><Line /></I18nProvider>);
    expect(screen.queryByText(en['welcome.find'])).not.toBeInTheDocument();
    expect(m.asked).toEqual(['vi']);
    await m.finish('vi');
    expect(screen.getByText(vi_())).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('vi');
  });

  it('when the saved language cannot be fetched the app opens in English and keeps the choice', async () => {
    const m = manual();
    const mem = memory('vi');
    render(<I18nProvider store={mem.store} catalogues={m.catalogues}><Line /></I18nProvider>);
    await m.finish('vi', 'fail');
    expect(screen.getByText(en['welcome.find'])).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(mem.state.saved).toBe('vi');
  });

  it('switching keeps the current text until the new one arrives, then saves', async () => {
    const m = manual();
    const mem = memory('en');
    render(<I18nProvider store={mem.store} catalogues={m.catalogues}><LanguageSwitcher /><Line /></I18nProvider>);
    await userEvent.click(screen.getByRole('button', { name: /Language/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    expect(screen.getByText(en['welcome.find'])).toBeInTheDocument();
    expect(mem.state.saved).toBe('en');
    await m.finish('vi');
    expect(screen.getByText(vi_())).toBeInTheDocument();
    expect(mem.state.saved).toBe('vi');
  });

  it('a failed switch says so and changes nothing', async () => {
    const m = manual();
    const mem = memory('en');
    render(<I18nProvider store={mem.store} catalogues={m.catalogues}><LanguageSwitcher /><DraftNote /><Line /></I18nProvider>);
    await userEvent.click(screen.getByRole('button', { name: /Language/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    await m.finish('vi', 'fail');
    expect(screen.getByRole('alert')).toHaveTextContent(en['lang.loadFailed']);
    expect(screen.getByText(en['welcome.find'])).toBeInTheDocument();
    expect(mem.state.saved).toBe('en');
  });
});
