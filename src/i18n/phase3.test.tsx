import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { languageOf, type LangCode, type MessageKey, type Profile } from '@culinerity/core';
import { AccessibilityView } from '../ui/AccessibilityView';
import { MealsView } from '../ui/MealsView';
import { MyFood } from '../ui/MyFood';
import { PhotoCredits } from '../ui/PhotoCredits';
import { TradeoffsView } from '../ui/TradeoffsView';
import { WhatIfView } from '../ui/WhatIfView';
import { I18nProvider } from './I18nProvider';
import type { LanguageStore } from './languageStore';

const NOW = new Date(2026, 9, 28, 12, 0, 0);
const store = (code: LangCode): LanguageStore => ({ load: () => code, save: () => {} });
const say = (code: LangCode, key: MessageKey) => languageOf(code).messages[key] as string;
const inLang = (code: LangCode, ui: React.ReactElement) => render(<I18nProvider store={store(code)}>{ui}</I18nProvider>);

afterEach(() => { document.documentElement.lang = 'en'; document.documentElement.dir = 'ltr'; });

describe.each(['vi', 'ar', 'ur'] as const)('phase 3 screens in %s', (code) => {
  it('My food setup: the step title, a tradition pill, a rule and the buttons are translated', () => {
    inLang(code, <MyFood value={undefined} now={NOW} onSave={() => {}} onClear={() => {}} onDone={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(say(code, 'food.step.0'));
    expect(screen.getByRole('button', { name: say(code, 'tradition.afghan') })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: say(code, 'common.next') })).toBeInTheDocument();
    expect(screen.queryByText('Next')).toBeNull();
  });

  it('Meals: the title, the empty week and the add button', () => {
    inLang(code, <MealsView meals={[]} traditions={['afghan']} now={NOW} onChange={() => {}} onSetUpFood={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(say(code, 'dest.meals'));
    expect(screen.getByText(say(code, 'meals.empty'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: say(code, 'meals.add') })).toBeInTheDocument();
    expect(screen.queryByText('Add a meal')).toBeNull();
  });

  it('Trade-offs: the title and the add button', () => {
    inLang(code, <TradeoffsView entries={[]} now={NOW} onChange={() => {}} onOpenBudget={() => {}} onOpenSupport={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(say(code, 'tradeoff.title'));
    expect(screen.getByRole('button', { name: say(code, 'tradeoff.add') })).toBeInTheDocument();
  });

  it('What if: the pick heading and a kind label', () => {
    const profile: Profile = { incomeWeekly: 900, housingWeekly: 450, otherFixedWeekly: 150, foodBudgetWeekly: 120 };
    inLang(code, <WhatIfView profile={profile} now={NOW} onChange={() => {}} onSeeSwaps={() => {}} onOpenBudget={() => {}} onOpenSupport={() => {}} onOpenNearby={() => {}} />);
    expect(screen.getByRole('heading', { name: say(code, 'wi.pickHeading') })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: say(code, 'wi.kind.rent-change') })).toBeInTheDocument();
  });

  it('Accessibility statement: translated headings and note, the long text stays English', () => {
    const { container } = inLang(code, <AccessibilityView onBack={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(say(code, 'a11y.title'));
    expect(screen.getByText(say(code, 'a11y.englishNote'))).toBeInTheDocument();
    expect(within(container).getByText(say(code, 'a11y.tested'))).toBeInTheDocument();
    expect(container.querySelector('[lang="en"]')?.textContent).toMatch(/We want Culinerity/);
  });

  it('Photo credits: the heading is translated', () => {
    const { container } = inLang(code, <PhotoCredits />);
    expect(container.querySelector('summary')?.textContent).toMatch(new RegExp(say(code, 'photo.credits').replace(/\{n\}.*$/, '').trim().slice(0, 4)));
  });
});
