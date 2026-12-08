import { useId, type ReactNode } from 'react';
import { useContentText } from '../i18n/contentText';
import { formatCalendarDay } from '../i18n/dateLocale';
import { useT } from '../i18n/I18nProvider';
import { POLICY_TEXT as P } from '../content/uiText';
import { WithEnglish, Words } from './Words';
import {
  areasByDisadvantage,
  StaticBenchmarkSource,
  type BenchmarkSource,
  type Indicator,
} from '@culinerity/core';
import { BarRows, type Bar } from './BarRows';
import { figureParts } from './BenchmarkRows';
import { CompactRows } from './CompactRows';
import { Disclosure } from './Disclosure';
import { PillButton } from './PillButton';
import { FoodAccessHeatmap } from './FoodAccessHeatmap';
import { ExternalLink } from './ExternalLink';
import { EnglishPageNote } from './EnglishPageNote';
import { PageHeader } from './PageHeader';
import { buildDataLicences } from '../content/dataLicences';
import { ScaleRows } from './ScaleRows';
import { ShareDial } from './ShareDial';

interface Props {
  now: Date;
  source?: BenchmarkSource;
  /** Shows the link to the accessibility statement at the foot of the page. */
  onOpenAccessibility?: () => void;
}

const DEFAULT_SOURCE = new StaticBenchmarkSource();

/** Which dataset rows sit in which section, by id. Every figure itself is read from the dataset. */
const FOODBANK_HEADLINE = 'p-hunger-national';
const FOODBANK_MORE = ['p-hunger-households-count', 'p-hunger-severe-share'];
const ABS_HEADLINE = 'p-abs-national-2023';
const VICTORIA = ['p-vphs-victoria-2022', 'p-vphs-barwon-2022', 'p-foodbank-vic-monthly'];
const FOODBANK_BARS = ['p-hunger-single-parent', 'p-hunger-disability', 'p-hunger-renters', 'p-hunger-casual-trend', 'p-hunger-middle-income-trend', 'p-hunger-high-income'];
const ABS_BARS = ['p-abs-single-parent', 'p-abs-lowest-quintile'];
const STUDENTS = ['p-student-tas-2022', 'p-student-tas-2024', 'p-youth-one-in-five', 'p-student-hardship', 'p-abs-group-households', 'b-student-ua-living-costs'];
const RELIEF = ['p-relief-ever-used', 'p-relief-past-year', 'p-relief-shame', 'p-vic-food-relief-budget'];
const COST_HEADLINE = ['b-cpi-food-melbourne', 'b-cpi-food-australia'];
const COST_MORE = ['b-poverty-line-single', 'b-poverty-line-couple-2kids', 'b-jobseeker-shortfall', 'b-parenting-shortfall', 'p-poverty-jobseeker'];

const EVIDENCE = { strong: P.evidenceStrong, moderate: P.evidenceModerate, mixed: P.evidenceMixed, weak: P.evidenceWeak } as const;

const longDate = (iso: string): string => formatCalendarDay(iso, { day: 'numeric', month: 'long', year: 'numeric' });

function Section({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="font-display text-[24px]">{title}</h2>
      {children}
    </section>
  );
}

function Group({ title, caption, children }: { title: ReactNode; caption: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="grid gap-2">
      <h3 id={id} className="text-lg font-semibold text-balance">{title}</h3>
      <p className="text-sm text-pretty text-muted">{caption}</p>
      {children}
    </div>
  );
}

/** What the data says about food insecurity, where each figure comes from and what the evidence says helps. Read-only: no user data. */
export function PolicyView({ now, source = DEFAULT_SOURCE, onOpenAccessibility }: Props) {
  const t = useT();
  const { tx } = useContentText();
  const sources = source.sources();
  // Only the groups this page shows; the what-if figures belong to that view and never appear here.
  const all = [...source.indicators('policy'), ...source.indicators('budget')];
  const byId = (id: string) => all.find((i) => i.id === id);
  const pick = (ids: string[]): Indicator[] => ids.flatMap((id) => byId(id) ?? []);
  const shown: Indicator[] = [];
  const compact = (ids: string[], hideFigure?: string) => {
    const list = pick(ids);
    shown.push(...list);
    return <CompactRows indicators={list} sources={sources} now={now} hideFigure={hideFigure} />;
  };
  const dial = (id: string) => {
    const i = byId(id);
    if (!i || i.value === null) return null;
    const f = figureParts(i);
    return (
      <div className="grid justify-items-start gap-1">
        <ShareDial value={i.value} text={f.main} label={`${f.main} ${tx(f.unit)}`} />
        <p className="text-base font-semibold text-pretty"><Words of={f.unit} /></p>
      </div>
    );
  };
  const bars = (ids: string[]): Bar[] =>
    pick(ids).map((i) => {
      shown.push(i);
      const f = figureParts(i);
      const details = [
        ...(i.previous ? [<Words of={P.earlier} values={{ value: figureParts({ ...i, value: i.previous.value, display: undefined }).main, period: <Words of={i.previous.period} /> }} />] : []),
        ...(i.note ? [<Words of={i.note} />] : []),
      ];
      return { id: i.id, label: <Words of={i.label} />, value: i.value ?? 0, text: f.main, of: tx(f.unit), details };
    });
  const barSource = (id: string) => {
    const s = sources.find((x) => x.id === byId(id)?.sourceId);
    return s ? <ExternalLink href={s.url}>{s.publisher}</ExternalLink> : null;
  };

  const areas = areasByDisadvantage(source.areas());
  const interventions = source.interventions();
  const noCosts = interventions.length > 0 && interventions.every((i) => i.costPerPersonAud === null);

  // The page body is built first so the source list can follow what was actually shown.
  const sectionHow = (
    <Section id="how-many" title={<Words of={P.howTitle} />}>
      <p className="text-base text-pretty"><Words of={P.howDefinition} /></p>
      <Group
        title={<span lang="en">Foodbank Hunger Report 2025</span>}
        caption={<Words of={P.foodbankCaption} />}
      >
        {dial(FOODBANK_HEADLINE)}
        {compact([FOODBANK_HEADLINE, ...FOODBANK_MORE], FOODBANK_HEADLINE)}
      </Group>
      <Group
        title={<span lang="en">Australian Bureau of Statistics, 2023</span>}
        caption={<Words of={P.absCaption} />}
      >
        {dial(ABS_HEADLINE)}
        {compact([ABS_HEADLINE], ABS_HEADLINE)}
      </Group>
      <Group title={<span lang="en">Victoria</span>} caption={<Words of={P.vphsCaption} />}>
        {compact(VICTORIA)}
      </Group>
    </Section>
  );

  const sectionWho = (
    <Section id="who" title={<Words of={P.whoTitle} />}>
      <BarRows
        title="Foodbank Hunger Report 2025"
        caption={<><Words of={P.whoFoodbank} /> <br />{barSource(FOODBANK_BARS[0])}</>}
        bars={bars(FOODBANK_BARS)}
      />
      <BarRows
        title="Australian Bureau of Statistics, 2023"
        caption={<><Words of={P.whoAbs} /> <br />{barSource(ABS_BARS[0])}</>}
        bars={bars(ABS_BARS)}
      />
    </Section>
  );

  const sectionStudents = (
    <Section id="students" title={<Words of={P.studentsTitle} />}>
      <p className="text-sm text-pretty text-muted"><Words of={P.notMelbourne} /></p>
      {compact(STUDENTS)}
    </Section>
  );

  const sectionAreas = (
    <Section id="areas" title={<Words of={P.areasTitle} />}>
      <p className="text-sm text-pretty text-muted"><Words of={P.areasIntro} /></p>
      <ScaleRows areas={areas} />
      <Disclosure summary={<Words of={P.howToRead} />}>
        <p className="pt-1 text-sm text-pretty text-muted"><Words of={P.seifa} /></p>
      </Disclosure>
    </Section>
  );

  const sectionAccess = (
    <Section id="access" title={<Words of={P.accessTitle} />}>
      <FoodAccessHeatmap now={now} />
    </Section>
  );

  const sectionHelps = (
    <Section id="helps" title={<Words of={P.helpsTitle} />}>
      <p className="text-sm text-pretty text-muted">
        <Words of={P.thin} />
        {noCosts && <> <Words of={P.noCosts} /></>}
      </p>
      <ul className="grid gap-4">
        {interventions.map((i) => {
          const s = sources.find((x) => x.id === i.sourceId);
          return (
            <li key={i.id} className="grid gap-1">
              <h3 className="text-lg font-semibold text-balance"><Words of={i.label} /></h3>
              <p className="text-base font-semibold"><Words of={EVIDENCE[i.evidence]} /></p>
              <Disclosure summary={<Words of={P.details} />}>
                <div className="grid gap-1 pb-2">
                  <p className="text-base text-pretty"><Words of={i.summary} /></p>
                  {s && <p className="text-sm text-muted"><Words of={P.source} values={{ publisher: s.publisher }} /></p>}
                </div>
              </Disclosure>
            </li>
          );
        })}
      </ul>
      <div className="grid gap-0">
        <p className="text-sm text-muted"><Words of={P.evidenceSources} /></p>
        <div className="flex flex-wrap gap-x-4">
          {[...new Set(interventions.map((i) => i.sourceId))].flatMap((id) => sources.find((x) => x.id === id) ?? []).map((x) => (
            <ExternalLink key={x.id} href={x.url}>{x.publisher}</ExternalLink>
          ))}
        </div>
      </div>
      <h3 className="text-lg font-semibold"><Words of={P.reliefTitle} /></h3>
      {compact(RELIEF)}
    </Section>
  );

  const sectionCost = (
    <Section id="cost" title={<Words of={P.costTitle} />}>
      <p className="text-sm text-pretty text-muted"><Words of={P.sameAsBudget} /></p>
      {compact(COST_HEADLINE)}
      <Disclosure summary={<Words of={P.moreCost} />}>
        <div className="grid gap-1 pt-1">
          {compact(COST_MORE)}
          <p className="text-sm text-pretty">{t('bench.povertyNote')}</p>
        </div>
      </Disclosure>
    </Section>
  );

  const usedIds = new Set([...shown.map((i) => i.sourceId), ...areas.map((a) => a.sourceId), ...interventions.map((i) => i.sourceId)]);
  const used = sources.filter((s) => usedIds.has(s.id));
  const sectionAbout = (
    <Section id="about" title={<Words of={P.aboutTitle} />}>
      <h3 className="text-lg font-semibold"><Words of={P.sources} /></h3>
      <Disclosure summary={<Words of={P.showSources} values={{ n: used.length }} />}>
      <ul aria-label={tx(P.sources)} className="grid gap-3 pt-2">
        {used.map((s) => (
          <li key={s.id} className="grid gap-0.5">
            <p className="text-base font-semibold text-pretty">{s.publisher}</p>
            <ExternalLink href={s.url}>{s.title}</ExternalLink>
            <p className="text-sm text-pretty text-muted"><Words of={P.published} values={{ published: s.published, licence: s.licence, date: longDate(s.accessed) }} /></p>
          </li>
        ))}
      </ul>
      </Disclosure>
      <Disclosure summary={<Words of={P.placeCredits} />}>
        <ul aria-label={tx(P.placeCredits)} lang="en" dir="ltr" className="grid gap-3 pt-2 text-start text-sm text-pretty">
          {buildDataLicences(null).filter((l) => l.id === 'overture' || l.id === 'cdla-permissive-2.0' || l.id === 'vicmap-lga' || l.id === 'clue-register' || l.id === 'liquor-register' || l.id === 'casey-food-relief').map((l) => (
            <li key={l.id} className="grid justify-items-start">
              <p><span className="font-semibold">{l.label}.</span> {l.text}</p>
              <ExternalLink href={l.url}>{l.label}</ExternalLink>
            </li>
          ))}
        </ul>
      </Disclosure>
      <Disclosure summary={<Words of={P.caveats} />}>
        <ul aria-label={tx(P.caveats)} className="grid list-disc gap-2 ps-5 pt-1 text-sm text-pretty">
          {source.caveats().map((c) => <li key={c}><Words of={c} /></li>)}
        </ul>
      </Disclosure>
      <Disclosure summary={<Words of={P.notFound} />}>
        <p className="pt-1 text-sm text-pretty text-muted"><Words of={P.noNumber} /></p>
        <ul aria-label={tx(P.notFound)} className="grid list-disc gap-2 ps-5 pt-1 text-sm text-pretty">
          {source.notFound().map((g) => <li key={g}><Words of={g} /></li>)}
        </ul>
      </Disclosure>
      <p className="text-sm text-muted"><Words of={P.updated} values={{ date: longDate(source.updated()) }} /></p>
      <p className="text-sm text-muted"><Words of={P.general} /></p>
    </Section>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <WithEnglish untranslated={<EnglishPageNote heading="official.policy" />}>
      <div className="grid gap-4">
        <PageHeader photo="policy-shared-meal" size={80}>
          <h1 tabIndex={-1} className="font-display text-[30px] text-balance outline-none max-[359px]:text-[26px]"><Words of={P.title} /></h1>
        </PageHeader>
        <p className="text-base text-pretty text-muted"><Words of={P.intro} /></p>
      </div>
      {sectionHow}
      {sectionWho}
      {sectionStudents}
      {sectionAreas}
      {sectionAccess}
      {sectionHelps}
      {sectionCost}
      {sectionAbout}
      </WithEnglish>
      {onOpenAccessibility && (
        <PillButton variant="text" onClick={onOpenAccessibility} className="-ms-3 justify-self-start">
          {t('a11y.link')}
        </PillButton>
      )}
    </div>
  );
}
