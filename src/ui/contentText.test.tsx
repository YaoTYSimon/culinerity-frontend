import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HELPLINES, loadAllLanguages, placeTextKey, WHATIF_TEXT, type PlaceTextTable } from '@culinerity/core';
import { A11Y_TEXT, FOOD_SAFETY_TEXT, HELP_TEXT, POLICY_TEXT, WHATIF_NOTICE } from '../content/uiText';
import { ContentTextContext } from '../i18n/contentText';
import { I18nProvider } from '../i18n/I18nProvider';
import type { LanguageStore } from '../i18n/languageStore';
import { contentStrings } from '../../packages/core/src/i18n/contentStrings';
import * as uiText from '../content/uiText';
import { AccessibilityView } from './AccessibilityView';
import { FoodSafetyView } from './FoodSafetyView';
import { PolicyView } from './PolicyView';
import { HelpDisclosure } from './SupportCard';
import { BothWords, Words } from './Words';

const arabic: LanguageStore = { load: () => 'ar', save: () => {} };
/** A stand-in translation that keeps every number and place, marked so a test can tell it from English. */
const MARK = '〔ar〕';
const mark = (english: string) => `${MARK}${english}`;
const tableOf = (strings: string[]): PlaceTextTable => Object.fromEntries(strings.map((s) => [placeTextKey(s), mark(s)]));

async function show(node: React.ReactNode, strings: string[]) {
  await loadAllLanguages();
  const load = () => Promise.resolve(tableOf(strings));
  return render(
    <I18nProvider store={arabic}>
      <ContentTextContext.Provider value={load}>{node}</ContentTextContext.Provider>
    </I18nProvider>,
  );
}
const { general, safety } = contentStrings();
const everything = [...general, ...safety, ...Object.values(uiText).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v)))];
const draft = () => screen.findAllByRole('button', { name: 'English' });

describe('screen text translated by its exact English', () => {
  it.each([
    ['accessibility statement', <AccessibilityView onBack={() => {}} />, A11Y_TEXT.intro],
    ['data and policy', <PolicyView now={new Date(2026, 11, 8)} />, POLICY_TEXT.howDefinition],
    ['food safety', <FoodSafetyView />, FOOD_SAFETY_TEXT.nothingStored],
  ])('%s: shows the translation, says it is a draft and offers the English', async (_name, view, line) => {
    const { container } = await show(view, everything);
    const [button] = await draft();
    expect(container.textContent).toContain(mark(line));
    expect(screen.getByText(mark(line), { exact: false })).toHaveAttribute('dir', 'rtl');
    fireEvent.click(button);
    expect(container.textContent).not.toContain(MARK);
    expect(container.textContent).toContain(line);
  });

  it('a help line shows the translation with its English under it, and dials the number the data holds', async () => {
    await show(<HelpDisclosure />, everything);
    await draft();
    const lifeline = screen.getAllByText(/〔ar〕If things feel heavy/)[0].closest('p')!;
    expect(lifeline.textContent).toContain(HELP_TEXT.lifeline.replace('{phone}', HELPLINES.lifeline.display).replace('{emergency}', '000'));
    expect(within(lifeline).getByRole('link', { name: HELPLINES.lifeline.display })).toHaveAttribute('href', `tel:${HELPLINES.lifeline.tel}`);
    expect(within(lifeline).getAllByRole('link')).toHaveLength(2);
  });

  it('a number written inside a sentence comes from the data; a translation that changed it is not shown', async () => {
    const number = HELPLINES['national-debt-helpline'].display;
    const wrong: PlaceTextTable = { [placeTextKey(WHATIF_NOTICE)]: `${MARK} 007 007 1800` };
    const { container } = render(
      <I18nProvider store={arabic}>
        <ContentTextContext.Provider value={() => Promise.resolve(wrong)}>
          <BothWords of={WHATIF_NOTICE} numbers={{ phone: number }} />
        </ContentTextContext.Provider>
      </I18nProvider>,
    );
    await Promise.resolve();
    expect(container.textContent).toBe(WHATIF_NOTICE);
  });

  it('fills a sentence’s places with the run-time values, never with translated numbers', async () => {
    const { container } = await show(<Words of={{ en: WHATIF_TEXT.billLands, values: { amount: '$120.00', week: 3 } }} />, everything);
    await screen.findByText(/〔ar〕/);
    expect(container.textContent).toBe('〔ar〕A one-off bill of $120.00 would land in week 3.');
  });

  it('keeps the English, marked as English, where a sentence has no translation', async () => {
    await show(<><Words of="Not translated." /> <Words of={A11Y_TEXT.intro} /></>, [A11Y_TEXT.intro]);
    await screen.findByText(mark(A11Y_TEXT.intro));
    expect(screen.getByText('Not translated.')).toHaveAttribute('lang', 'en');
  });
});
