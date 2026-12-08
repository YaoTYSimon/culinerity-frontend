import { Fragment, useState, type ReactNode } from 'react';
import { fillPlaces, sayPhrase, type Phrase } from '@culinerity/core';
import { ShowEnglishContext, useContentText } from '../i18n/contentText';
import { useI18n } from '../i18n/I18nProvider';

/** Temperatures, phone numbers (digit groups with spaces) and dollar amounts, which right-to-left text would otherwise reorder. */
const LEFT_TO_RIGHT = /(-?\d+(?:\.\d+)?\s?°C|\+?\(?\d+\)?(?: \(?\d+\)?)+|\$\d+(?:\.\d+)?)/;

/** Keeps each of those reading left to right, so "03 8351 5336" is not shown as "5336 8351 03". */
/** A temperature never wraps away from its unit. */
const together = (text: string): string => text.replace(/ °C/g, '\u00a0°C');

const keepNumbers = (text: string): ReactNode => text.split(LEFT_TO_RIGHT).map((part, i) => (i % 2 ? <bdi key={i} dir="ltr">{part}</bdi> : part));

/**
 * A piece of text in its own language and direction: translated, or the English it came from (marked so, which in a
 * right-to-left page keeps its dots and full stops at its end). English pages get no wrapper.
 */
export function Foreign({ translated, children }: { translated: boolean; children: ReactNode }) {
  const { language } = useI18n();
  if (language.code === 'en') return <>{children}</>;
  if (!translated) return <span lang="en" dir="auto">{children}</span>;
  return <span lang={language.tag} dir={language.dir}>{language.dir === 'rtl' && typeof children === 'string' ? keepNumbers(children) : children}</span>;
}

/** Puts elements (a phone link) into a sentence's `{name}` places. */
function fill(text: string, values: Record<string, ReactNode>, rtl: boolean): ReactNode {
  if (Object.values(values).every((v) => typeof v === 'string' || typeof v === 'number')) return fillPlaces(text, values as Record<string, string | number>);
  return text.split(/(\{\w+\})/).map((part, i) => {
    const name = i % 2 ? part.slice(1, -1) : '';
    if (name in values) return <bdi key={i}>{values[name]}</bdi>;
    return <Fragment key={i}>{rtl ? keepNumbers(part) : part}</Fragment>;
  });
}

/**
 * Screen text translated by its exact English (`useContentText`). Give a template and what fills its places, or a
 * `Phrase` built by core; each sentence of a phrase is marked with the language it is actually in.
 */
export function Words({ of, values, numbers = {} }: { of: string | Phrase; values?: Record<string, ReactNode>; numbers?: Record<string, string> }) {
  const { language } = useI18n();
  const { lookup, say } = useContentText();
  if (typeof of !== 'string' && 'parts' in of) {
    return <>{of.parts.map((p, i) => <Fragment key={i}>{i > 0 && ' '}<Words of={p} /></Fragment>)}</>;
  }
  const english = typeof of === 'string' ? of : of.en;
  const found = lookup(english);
  // `numbers` are phone numbers written inside the English: they are put back from the data, and a translation that
  // does not hold one exactly is not shown.
  const pinned = Object.entries(numbers);
  const translation = found !== undefined && pinned.every(([, number]) => found.includes(number)) ? found : undefined;
  let text = typeof of === 'string' ? (translation ?? of) : say(of);
  for (const [name, number] of pinned) text = text.split(number).join(`{${name}}`);
  text = together(text);
  const filled = pinned.length ? { ...numbers, ...values } : values;
  return <Foreign translated={translation !== undefined}>{filled ? fill(text, filled, language.dir === 'rtl') : text}</Foreign>;
}

/**
 * Help lines and food safety warnings: the translation, with the English it came from under it. `plain` fills the
 * English copy where `values` holds links, so a number is not offered to dial twice.
 */
export function BothWords({ of, values, plain, numbers }: { of: string | Phrase; values?: Record<string, ReactNode>; plain?: Record<string, ReactNode>; numbers?: Record<string, string> }) {
  const { lookup } = useContentText();
  const first = typeof of === 'string' || !('parts' in of) ? of : of.parts[0];
  const translated = lookup(typeof first === 'string' ? first : 'en' in first ? first.en : '') !== undefined;
  return (
    <>
      <Words of={of} values={values} numbers={numbers} />
      {translated && (
        <ShowEnglishContext.Provider value>
          <span dir="ltr" className="block text-start text-sm text-muted">
            <Words of={typeof of === 'string' ? of : sayPhrase(of)} values={plain ?? values} numbers={numbers} />
          </span>
        </ShowEnglishContext.Provider>
      )}
    </>
  );
}

/** The "English" button of a translated section: pressed shows the original words. */
export function EnglishButton({ pressed, onToggle }: { pressed: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      lang="en"
      aria-pressed={pressed}
      onClick={onToggle}
      className={`focus-ring motion-colors inline-flex min-h-11 items-center rounded-full px-4 font-semibold ${pressed ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'}`}
    >
      English
    </button>
  );
}

/** Says a translation is a draft and offers the original. */
export function DraftLine({ pressed, onToggle }: { pressed: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  return (
    <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
      <span>{t('lang.draft')}</span>
      <EnglishButton pressed={pressed} onToggle={onToggle} />
    </p>
  );
}

/**
 * A section with safety, help, money or legal wording: when it is translated it says so and can be read in English.
 * `untranslated` is what to say instead while there is nothing but English.
 */
export function WithEnglish({ children, untranslated = null }: { children: ReactNode; untranslated?: ReactNode }) {
  const { language } = useI18n();
  const { available } = useContentText();
  const [original, setOriginal] = useState(false);
  if (language.code === 'en') return <>{children}</>;
  return (
    <ShowEnglishContext.Provider value={original}>
      {available ? <DraftLine pressed={original} onToggle={() => setOriginal((v) => !v)} /> : untranslated}
      {children}
    </ShowEnglishContext.Provider>
  );
}
