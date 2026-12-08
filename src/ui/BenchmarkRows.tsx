import { dateLocale } from '../i18n/dateLocale';
import { useContentText } from '../i18n/contentText';
import { useT } from '../i18n/I18nProvider';
import { Disclosure } from './Disclosure';
import { ExternalLink } from './ExternalLink';
import { isOlderData, periodText, StaticBenchmarkSource, unitText, verificationLabel, type BenchmarkSource, type Indicator, type Source } from '@culinerity/core';
import { Words } from './Words';

interface Props {
  now: Date;
  source?: BenchmarkSource;
}

const DEFAULT_SOURCE = new StaticBenchmarkSource();

/** The rows shown by default, in this order, chosen by id; every other budget figure sits under "More figures". */
export const HEADLINE_IDS = ['b-cpi-food-melbourne', 'b-cpi-food-australia', 'b-hes-food-share-low-income', 'b-poverty-line-single'];

/** The figure exactly as sourced, split so the number can be large and its unit small. */
export function figureParts(i: Indicator): { main: string; unit: string } {
  const unit = unitText(i);
  if (i.display) return { main: i.display, unit };
  const v = typeof i.value === 'number' ? i.value.toLocaleString(dateLocale(), { minimumFractionDigits: i.decimals ?? 0, maximumFractionDigits: Math.max(i.decimals ?? 0, 20) }) : String(i.value);
  if (i.unit.startsWith('AUD')) return { main: `$${v}`, unit };
  return { main: i.unit.startsWith('%') ? `${v}%` : v, unit };
}


/** The earlier figure as sourced, for example "4%, 2020". `tx` translates the period's words. */
export function previousText(i: Indicator, tx: (english: string) => string = (s) => s): string | null {
  if (!i.previous) return null;
  const { main } = figureParts({ ...i, value: i.previous.value, display: undefined });
  return `${main}, ${tx(i.previous.period)}`;
}

/** What a figure covers, when, and how it was measured: each as the source words it. */
export function Coverage({ indicator: i }: { indicator: Indicator }) {
  return (
    <p>
      <Words of={i.scope} />. <Words of={periodText(i)} />.
      {i.measure && <> <Words of={i.measure} />.</>}
    </p>
  );
}

/** One sourced figure: label, number, scope, notes, how it was read and a link. `figure={false}` leaves the number to a dial. */
export function BenchmarkRow({ indicator, source, now, figure: showFigure = true }: { indicator: Indicator; source?: Source; now: Date; figure?: boolean }) {
  const figure = figureParts(indicator);
  const { tx } = useContentText();
  const earlier = previousText(indicator, tx);
  const t = useT();
  return (
    <li className="grid gap-1 py-3">
      <p className="text-base font-semibold text-pretty"><Words of={indicator.label} /></p>
      {showFigure && (
        <p className="break-words" data-figure>
          <span className="font-display text-[34px]">{indicator.display ? <Words of={figure.main} /> : figure.main}</span>
          {figure.unit && <span className="block text-base font-semibold text-pretty"><Words of={figure.unit} /></span>}
        </p>
      )}
      {isOlderData(indicator, now) && <p className="text-sm font-semibold text-pretty">{t('bench.older')}</p>}
      <Disclosure summary={t('bench.about')}>
        <div className="grid gap-1 pb-2 text-sm text-pretty text-muted">
          {earlier && <p>{t('bench.earlier', { text: earlier })}</p>}
          <Coverage indicator={indicator} />
          {indicator.note && <p><Words of={indicator.note} /></p>}
          <p><Words of={verificationLabel(indicator.verification)} /></p>
        </div>
      </Disclosure>
      {source && <ExternalLink href={source.url}>{source.publisher}</ExternalLink>}
    </li>
  );
}

/** Sourced context for a food budget. Values, links and labels come from the dataset; nothing is typed in here. */
export function BenchmarkRows({ now, source = DEFAULT_SOURCE }: Props) {
  const t = useT();
  const sources = source.sources();
  const all = source.indicators('budget');
  const headline = HEADLINE_IDS.flatMap((id) => all.find((i) => i.id === id) ?? []);
  const more = all.filter((i) => !HEADLINE_IDS.includes(i.id));
  const gaps = source.notFound('budget');
  const rows = (list: Indicator[]) => (
    <ul className="grid">
      {list.map((i) => (
        <BenchmarkRow key={i.id} indicator={i} source={sources.find((s) => s.id === i.sourceId)} now={now} />
      ))}
    </ul>
  );
  return (
    <section aria-labelledby="compares" className="grid gap-3">
      <h2 id="compares" className="font-display text-[24px]">{t('bench.title')}</h2>
      <Disclosure summary={t('bench.show')}>
      <div className="grid gap-3 pt-1">
      <p className="text-sm text-pretty text-muted">{t('bench.published')}</p>
      {rows(headline)}
      <p className="text-sm text-pretty">{t('bench.povertyNote')}</p>
      {more.length > 0 && (
        <Disclosure summary={t('bench.more')}>
          {rows(more)}
        </Disclosure>
      )}
      {gaps.length > 0 && (
        <Disclosure summary={t('bench.notFound')}>
          <div className="grid gap-1">
            <p className="text-sm text-muted">{t('bench.noNumber')}</p>
            <ul className="grid list-disc gap-1 pl-5 text-sm text-pretty text-muted">
              {gaps.map((g) => <li key={g}><Words of={g} /></li>)}
            </ul>
          </div>
        </Disclosure>
      )}
      <p className="text-sm text-muted">{t('bench.general')}</p>
      </div>
      </Disclosure>
    </section>
  );
}
