import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { placeTextKey, type LangCode, type Place, type PlaceTextTable } from '@culinerity/core';
import { I18nProvider } from '../i18n/I18nProvider';
import { PlaceTextContext, type PlaceTextLoader } from '../i18n/placeText';
import { CheckedMarks, NearbyPlaceRow } from './NearbyPlaceRow';

const NOTICE = 'Closed from 21 December 2026 to 4 January 2027.';
const place: Place = {
  id: 'p', name: 'Test Pantry', kind: 'food-relief', lat: -37.8, lng: 144.9, address: '1 Test Street', suburb: 'Testville',
  priceBand: 'free', priceBasis: 'stated', fit: ['packaged'], access: 'open', sourceId: 's', verification: 'primary', checked: '2026-12-01',
  note: 'Bring a bag.', hours: 'Mondays 9am to 1pm', notices: [{ text: NOTICE, until: '2027-01-04' }],
};
const table = (pairs: Record<string, string>): PlaceTextTable => Object.fromEntries(Object.entries(pairs).map(([en, t]) => [placeTextKey(en), t]));
const AR = table({ 'Bring a bag.': 'أحضر كيسا.', 'Mondays 9am to 1pm': 'الاثنين 9 إلى 1', [NOTICE]: 'مغلق من 21 ديسمبر 2026 إلى 4 يناير 2027.' });

afterEach(cleanup);

function show(lang: LangCode, load: PlaceTextLoader, row = <NearbyPlaceRow item={{ place }} today="2026-12-08" />) {
  return render(
    <I18nProvider store={{ load: () => lang, save: () => {} }}>
      <PlaceTextContext.Provider value={load}><ul>{row}</ul></PlaceTextContext.Provider>
    </I18nProvider>,
  );
}
const open = () => fireEvent.click(screen.getByRole('button', { expanded: false, name: /Test Pantry/ }));
const english = () => screen.queryByRole('button', { name: 'English' });
const marked = (text: string, lang: string, dir: string) => {
  const els = screen.getAllByText(text);
  for (const el of els) {
    expect(el).toHaveAttribute('lang', lang);
    expect(el).toHaveAttribute('dir', dir);
  }
};

describe('place text in another language', () => {
  it('shows the row and Details translated, in the language and its direction, marked as an unchecked draft', async () => {
    const load = vi.fn(async () => AR);
    show('ar', load);
    await screen.findAllByText('الاثنين 9 إلى 1');
    open();
    marked('الاثنين 9 إلى 1', 'ar', 'rtl');
    marked('أحضر كيسا.', 'ar', 'rtl');
    expect(screen.queryByText('Bring a bag.')).toBeNull();
    expect(english()!.closest('p')!.textContent).toContain('مسودة');
    expect(load).toHaveBeenCalledWith('ar');
  });

  it('puts the whole row back into English on request, and back again', async () => {
    show('ar', async () => AR);
    await screen.findAllByText('الاثنين 9 إلى 1');
    open();
    fireEvent.click(english()!);
    expect(english()).toHaveAttribute('aria-pressed', 'true');
    marked('Bring a bag.', 'en', 'auto');
    marked('Mondays 9am to 1pm', 'en', 'auto');
    marked(NOTICE, 'en', 'auto');
    expect(screen.queryByText('أحضر كيسا.')).toBeNull();
    fireEvent.click(english()!);
    marked('أحضر كيسا.', 'ar', 'rtl');
  });

  it('keeps a phone number and a price in reading order inside right-to-left text', async () => {
    const { container } = show('ar', async () => table({ 'Bring a bag.': 'الهاتف (03) 9347 7077. السعر $4.50.' }));
    await waitFor(() => expect(container.querySelector('bdi')).not.toBeNull());
    expect([...container.querySelectorAll('bdi[dir="ltr"]')].map((b) => b.textContent)).toEqual(['(03) 9347 7077', '$4.50']);
  });

  it('shows English where one string has no translation, such as after its wording changed', async () => {
    show('ar', async () => table({ 'Bring a bag': 'قديم', 'Mondays 9am to 1pm': 'الاثنين 9 إلى 1' }));
    await screen.findAllByText('الاثنين 9 إلى 1');
    open();
    marked('Bring a bag.', 'en', 'auto');
    expect(screen.queryByText('قديم')).toBeNull();
  });

  it('stays in English, with no draft line, when the file cannot be fetched', async () => {
    const load = vi.fn(() => Promise.reject(new Error('offline')));
    show('ar', load);
    await waitFor(() => expect(load).toHaveBeenCalled());
    open();
    marked('Bring a bag.', 'en', 'auto');
    expect(english()).toBeNull();
  });

  it('fetches nothing in English', () => {
    const load = vi.fn(async () => AR);
    show('en', load);
    open();
    expect(load).not.toHaveBeenCalled();
    expect(english()).toBeNull();
  });

  it('shortens a Chinese notice on the row by characters, keeping the Details one whole', async () => {
    const long = '圣诞节和新年期间本食品站从2026年12月21日起至2027年1月4日止暂停所有服务，请在前往之前先打电话向工作人员确认开放时间。';
    show('zh-Hans', async () => table({ [NOTICE]: long }));
    await screen.findByText(long);
    const heads = screen.getAllByText(/…$/);
    expect(heads).toHaveLength(1);
    expect(heads[0].textContent!.length).toBeLessThanOrEqual(49);
    expect(heads[0]).toHaveAttribute('lang', 'zh-Hans');
  });

  it('translates every notice shown in full on a free food row', async () => {
    show('ar', async () => AR, <NearbyPlaceRow item={{ place }} today="2026-12-08" fullNotices />);
    await screen.findByText('مغلق من 21 ديسمبر 2026 إلى 4 يناير 2027.');
  });

  it('translates a worded amount, and fetches nothing for a bare figure', async () => {
    const load = vi.fn(async () => table({ 'about $4': 'حوالي $4' }));
    const { unmount } = show('ar', load, <li><CheckedMarks place={{ ...place, priceBand: 'budget', charge: { amount: '$4' } }} today="2026-12-08" /></li>);
    expect(load).not.toHaveBeenCalled();
    unmount();
    show('ar', load, <li><CheckedMarks place={{ ...place, priceBand: 'budget', charge: { amount: 'about $4' } }} today="2026-12-08" /></li>);
    expect(await within(screen.getByRole('listitem')).findByText(/حوالي \$4/)).toBeInTheDocument();
  });
});
