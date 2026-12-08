import { isOlderData, verificationLabel, type Indicator, type Source } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { useContentText } from '../i18n/contentText';
import { Coverage, figureParts, previousText } from './BenchmarkRows';
import { Words } from './Words';
import { Disclosure } from './Disclosure';
import { ExternalLink } from './ExternalLink';

interface Props {
  indicators: Indicator[];
  sources: Source[];
  now: Date;
  /** A row whose number is drawn elsewhere (a dial), so it is left out of the row. */
  hideFigure?: string;
}

/**
 * Shorter rows for a group of figures: label, figure, and what must stay visible ("Older data", "Press report only").
 * Period, measure, notes and how the figure was read sit under "About this figure"; each source is linked once, under the group.
 */
export function CompactRows({ indicators, sources, now, hideFigure }: Props) {
  const t = useT();
  const { tx } = useContentText();
  const used = sources.filter((s) => indicators.some((i) => i.sourceId === s.id));
  // Two sources from one publisher would read as a repeat, so they are told apart by title.
  const samePublisher = new Set(used.map((s) => s.publisher)).size < used.length;
  return (
    <div className="grid gap-1">
      <ul className="grid">
        {indicators.map((i) => {
          const f = figureParts(i);
          const earlier = previousText(i, tx);
          const flags = [i.verification === 'press' ? tx(verificationLabel('press')) : null, isOlderData(i, now) ? t('bench.older') : null].filter(Boolean);
          return (
            <li key={i.id} className="grid gap-0.5 py-2">
              <p className="text-base font-semibold text-pretty"><Words of={i.label} /></p>
              {i.id !== hideFigure && (
                <p className="break-words" data-figure>
                  <span className="font-display text-[28px]">{i.display ? <Words of={f.main} /> : f.main}</span>
                  {f.unit && <span className="text-base font-semibold text-pretty"> <Words of={f.unit} /></span>}
                </p>
              )}
              {flags.length > 0 && <p className="text-sm font-semibold text-pretty">{flags.join(' · ')}</p>}
              <Disclosure summary={t('bench.about')}>
                <div className="grid gap-1 pb-2 text-sm text-pretty text-muted">
                  <Coverage indicator={i} />
                  {earlier && <p>{t('bench.earlier', { text: earlier })}</p>}
                  {i.note && <p><Words of={i.note} /></p>}
                  {i.verification !== 'press' && <p><Words of={verificationLabel(i.verification)} /></p>}
                </div>
              </Disclosure>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">
        {t('bench.source', { n: used.length })}
      </p>
      <div className="flex flex-wrap gap-x-4">
        {used.map((s) => <ExternalLink key={s.id} href={s.url}>{samePublisher ? `${s.publisher}: ${s.title}` : s.publisher}</ExternalLink>)}
      </div>
    </div>
  );
}
