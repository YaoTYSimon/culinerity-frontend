import { foodSafetyData, sourcesFor, type FoodSafetyContact, type FoodSafetyData } from '@culinerity/core';
import { FOOD_SAFETY_TEXT as F } from '../content/uiText';
import { useContentText } from '../i18n/contentText';
import { formatCalendarDay } from '../i18n/dateLocale';
import { EnglishPageNote } from './EnglishPageNote';
import { Disclosure } from './Disclosure';
import { ExternalLink } from './ExternalLink';
import { FocusHeading } from './FocusHeading';
import { BothWords, WithEnglish, Words } from './Words';

const longDate = (iso: string): string => formatCalendarDay(iso, { day: 'numeric', month: 'long', year: 'numeric' });

/** The number and an official name come from the data; only the other words are translated, with the English under them. */
function Call({ contact }: { contact: FoodSafetyContact }) {
  return (
    <li>
      <a
        href={`tel:${contact.tel}`}
        className="focus-ring motion-colors inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-3xl bg-surface px-4 py-1 text-lg font-semibold"
      >
        <span><BothWords of={contact.name} /></span>{' '}
        <span dir="ltr" className="whitespace-nowrap underline underline-offset-4">{contact.display}</span>{' '}
        <span className="text-sm font-normal text-muted"><BothWords of={contact.hours} /></span>
      </a>
    </li>
  );
}

/** A short, sourced reference. Reads a bundled dataset only: no requests, no storage, nothing about the person. */
export function FoodSafetyView({ data = foodSafetyData }: { data?: FoodSafetyData }) {
  const { tx } = useContentText();
  return (
    <div className="grid gap-8">
      <WithEnglish>
        <header className="grid gap-3">
          <FocusHeading><Words of={F.title} /></FocusHeading>
          <EnglishPageNote heading="official.foodSafety" official />
          <p className="text-base leading-7 text-pretty"><BothWords of={F.intro} /></p>
        </header>

        {data.sections.map((section) => (
          <section key={section.id} aria-labelledby={`fs-${section.id}`} className="grid gap-3">
            <h2 id={`fs-${section.id}`} className="font-display text-[24px] text-balance"><Words of={section.title} /></h2>
            <ul className="grid gap-2">
              {section.lines.map((line) => (
                <li key={line.text} className="text-base leading-7 text-pretty">
                  <BothWords of={line.text} />
                </li>
              ))}
            </ul>
            {section.id === 'who' && (
              <ul className="grid justify-items-start gap-2" aria-label={tx(F.phones)}>
                {data.contacts.map((c) => <Call key={c.id} contact={c} />)}
              </ul>
            )}
            <p className="text-sm text-pretty text-muted">
              <Words of={F.from} values={{ titles: sourcesFor(section.id, data).map((s) => s.title).join('; ') }} />
            </p>
          </section>
        ))}

        <section aria-labelledby="fs-sources" className="grid gap-3">
          <h2 id="fs-sources" className="font-display text-[24px] text-balance"><Words of={F.sources} /></h2>
          <Disclosure summary={<Words of={F.sourcesAndDates} />}>
            <p className="pb-2 text-sm text-pretty text-muted"><Words of={F.sourcesIntro} /></p>
            <ul className="grid gap-4">
              {data.sources.map((s) => (
                <li key={s.id} className="grid justify-items-start gap-1">
                  <ExternalLink href={s.url}><span lang="en">{s.publisher}: {s.title}</span></ExternalLink>
                  <p className="text-sm text-pretty text-muted">
                    {s.reviewed && <><Words of={F.reviewed} values={{ date: longDate(s.reviewed) }} />{' '}</>}
                    <Words of={F.read} values={{ date: longDate(s.accessed) }} /> <span lang="en">{s.licence}</span>
                  </p>
                </li>
              ))}
            </ul>
          </Disclosure>
          <p className="text-sm text-pretty text-muted"><Words of={F.nothingStored} /></p>
        </section>
      </WithEnglish>
    </div>
  );
}
