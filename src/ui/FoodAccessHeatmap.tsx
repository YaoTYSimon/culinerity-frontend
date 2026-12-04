import { useId, useMemo, useState, type CSSProperties } from 'react';
import {
  ACCESS_KINDS,
  COUNCIL_POPULATION,
  COUNCIL_SEIFA,
  GAP_RULE,
  buildAccessCsv,
  countKindsByCouncil,
  rankGap,
  withNeed,
  type CouncilNeed,
  MAP_COUNCILS,
  POPULATION_PERIOD,
  councilAnchor,
  coreViewBox,
  councilLabel,
  countByCouncil,
  heatStep,
  rankAccess,
  runningPlaces,
  placeData,
  type AccessMeasure,
  type CouncilAccess,
  type Place,
} from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { dateLocale } from '../i18n/dateLocale';
import { buildDataLicences } from '../content/dataLicences';
import { Disclosure } from './Disclosure';
import { PillButton } from './PillButton';

interface Props {
  now: Date;
  /** Checked places; defaults to the bundled list. */
  places?: ReadonlyArray<Place>;
  /** Residents per council; defaults to the ABS figures. Pass `{}` to see counts only. */
  population?: Readonly<Record<string, number>>;
  /** SEIFA IRSD decile and score per council; defaults to the ABS figures. Pass `{}` to hide the Need vs places reading. */
  seifa?: Readonly<Record<string, { decile: number; score: number }>>;
}

type Reading = 'access' | 'need';

/** Need map: five bands of two SEIFA deciles each, the same accent ramp as heat (darker = more disadvantaged). */
const bandOf = (decile: number | null): number => (decile === null ? -1 : Math.floor((decile - 1) / 2));
const NEED_MIX = [100, 72, 46, 24, 10] as const;
export const needFill = (decile: number | null): string =>
  decile === null ? 'color-mix(in srgb, var(--ink) 10%, var(--bg))' : `color-mix(in srgb, var(--accent) ${NEED_MIX[bandOf(decile)]}%, var(--bg))`;

/** Saves text as a file from memory: no request, nothing stored. */
function saveText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Heat: one hue (the theme accent) mixed into the ground, step 0 is the plain land tone. Same ramp in every theme. */
const MIX = [0, 24, 46, 72, 100] as const;
export const heatFill = (step: number): string =>
  step === 0 ? 'color-mix(in srgb, var(--ink) 10%, var(--bg))' : `color-mix(in srgb, var(--accent) ${MIX[Math.min(step, MIX.length - 1)]}%, var(--bg))`;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const fmt = (v: number, measure: AccessMeasure) => (measure === 'count' ? String(v) : v.toFixed(1));

const VIEW = coreViewBox();
const ANCHORS = new Map(MAP_COUNCILS.filter((c) => c.core).map((c) => [c.name, councilAnchor(c.name)]));

/** Food access by council: checked places on a heat map drawn on the device, with a ranked list as the source of truth. No request, no storage. */
export function FoodAccessHeatmap({ now, places = placeData.places, population = COUNCIL_POPULATION, seifa = COUNCIL_SEIFA }: Props) {
  const t = useT();
  const running = useMemo(() => runningPlaces([...places], iso(now)), [places, now]);
  const rows = useMemo(() => countByCouncil(running, population), [running, population]);
  const needRows = useMemo(() => withNeed(rows, seifa), [rows, seifa]);
  const hasNeed = needRows.every((r) => r.decile !== null);
  const [reading, setReading] = useState<Reading>('access');
  const needMode = hasNeed && reading === 'need';
  const hasPopulation = rows.every((r) => r.per10k !== null);
  const [picked, setPicked] = useState<AccessMeasure>('per10k');
  const measure: AccessMeasure = hasPopulation ? picked : 'count';
  const ranked = useMemo(() => rankAccess(rows, measure), [rows, measure]);
  const valueOf = (r: CouncilAccess) => (measure === 'count' ? r.count : r.per10k ?? 0);
  const max = Math.max(0, ...rows.map(valueOf));
  const byName = new Map(rows.map((r) => [r.name, r]));
  const total = rows.reduce((s, r) => s + r.count, 0);
  const unit = t(measure === 'count' ? 'heat.unitCount' : 'heat.unitPer10k');
  const titleId = useId();
  const licences = buildDataLicences(null).filter((l) => l.id === 'vicmap-lga' || l.id === 'abs-erp' || l.id === 'abs-seifa');

  const legend = needMode
    ? [0, 1, 2, 3, 4].map((b) => ({ key: b, fill: needFill(b * 2 + 1), text: t('heat.decileBand', { a: b * 2 + 1, b: b * 2 + 2 }) }))
    : [0, 1, 2, 3, 4].map((st) => {
        const hi = (max * st) / 4;
        return { key: st, fill: heatFill(st), text: st === 0 ? t('heat.none') : t('heat.upTo', { n: fmt(measure === 'count' ? Math.ceil(hi) : hi, measure) }) };
      });
  const gap = useMemo(() => rankGap(needRows), [needRows]);
  const needByName = new Map(needRows.map((r) => [r.name, r]));
  const summary = needMode
    ? t('heat.needMapLabel')
    : t('heat.mapLabel', { unit, most: ranked[0] ? t('heat.most', { name: councilLabel(ranked[0].name), value: fmt(valueOf(ranked[0]), measure) }) : '' }).replace('  ', ' ');

  const download = () => {
    const header = [
      'Culinerity: food access by council. Made on this device; nothing was sent anywhere.',
      `Made on ${iso(now)}. Counts are places we checked, not all provision; a council with fewer checked places may still have plenty of help.`,
      `Checked places counted: ${ACCESS_KINDS.join(', ')}. Places that have ended are left out. Each is placed in the council its coordinates fall in.`,
      ...buildDataLicences(null).filter((l) => l.id === 'vicmap-lga' || l.id === 'abs-erp' || l.id === 'abs-seifa').map((l) => `${l.label}: ${l.text} ${l.url}`),
    ];
    saveText(`culinerity-food-access-${iso(now)}.csv`, buildAccessCsv(needRows, countKindsByCouncil(running), header));
  };

  const mapValue = (r: CouncilNeed): string => (needMode ? String(r.decile) : fmt(valueOf(r), measure));

  return (
    <div className="grid gap-4">
      <p className="text-base text-pretty">{t(needMode ? 'heat.needIntro' : 'heat.intro')}</p>

      {hasNeed && (
        <div role="group" aria-label={t('heat.mode')} className="flex flex-wrap gap-2">
          <PillButton variant={!needMode ? 'primary' : 'surface'} aria-pressed={!needMode} onClick={() => setReading('access')}>{t('heat.modeAccess')}</PillButton>
          <PillButton variant={needMode ? 'primary' : 'surface'} aria-pressed={needMode} onClick={() => setReading('need')}>{t('heat.modeNeed')}</PillButton>
        </div>
      )}

      {hasPopulation && !needMode && (
        <div role="group" aria-label={t('heat.measure')} className="flex flex-wrap gap-2">
          <PillButton variant={measure === 'per10k' ? 'primary' : 'surface'} aria-pressed={measure === 'per10k'} onClick={() => setPicked('per10k')}>{t('heat.per10k')}</PillButton>
          <PillButton variant={measure === 'count' ? 'primary' : 'surface'} aria-pressed={measure === 'count'} onClick={() => setPicked('count')}>{t('heat.places')}</PillButton>
        </div>
      )}
      {!hasPopulation && <p className="text-sm text-pretty text-muted">{t('heat.countsOnly')}</p>}

      <svg
        role="img"
        aria-label={summary}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        className="mx-auto block h-auto w-full max-w-[640px]"
        style={{ '--map-land': 'light-dark(color-mix(in srgb, var(--ink) 5%, var(--bg)), var(--bg))' } as CSSProperties}
      >
        {MAP_COUNCILS.map((c, i) => {
          const r = c.core ? byName.get(c.name) : undefined;
          const fill = r ? (needMode ? needFill(needByName.get(c.name)?.decile ?? null) : heatFill(heatStep(valueOf(r), max))) : 'var(--map-land)';
          return <path key={i} d={c.d} fillRule="evenodd" style={{ fill }} stroke="var(--bg)" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />;
        })}
        {needRows.map((r) => {
          const a = ANCHORS.get(r.name);
          if (!a) return null;
          const text = mapValue(r);
          const w = 16 + text.length * 14;
          return (
            <g key={r.name} aria-hidden="true">
              <rect x={a.x - w / 2} y={a.y - 14} width={w} height={28} rx={14} style={{ fill: 'var(--bg)' }} />
              <text x={a.x} y={a.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize={22} fontWeight={600} style={{ fill: 'var(--ink)' }}>{text}</text>
            </g>
          );
        })}
      </svg>

      <ul aria-label={t('heat.legend')} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {legend.map((l) => (
          <li key={l.key} className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block size-4 rounded-full" style={{ background: l.fill }} />
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-pretty text-muted">{t(needMode ? 'heat.needStronger' : 'heat.stronger')}</p>

      {needMode ? (
        <>
          <h3 id={titleId} className="text-lg font-semibold text-balance">{t('heat.gapRanked')}</h3>
          <p className="text-sm text-pretty text-muted">{t('heat.gapRule')}</p>
          <ol aria-labelledby={titleId} className="grid gap-3">
            {gap.map((r, i) => (
              <li key={r.name} className="grid gap-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-base font-semibold text-pretty"><span className="text-muted">{i + 1}.</span> {councilLabel(r.name)}</span>
                  <span className="shrink-0 rounded-full bg-surface px-3 py-1 text-sm font-semibold tabular-nums">{r.decile === null ? t('heat.noDecile') : t('heat.decile', { n: r.decile })}</span>
                </div>
                <p className="text-sm text-muted">
                  {r.per10k === null ? t('heat.count', { n: r.count }) : `${t('heat.perTenK', { v: r.per10k.toFixed(1) })}, ${t('heat.count', { n: r.count })}`}
                  {r.residents ? `, ${t('heat.residents', { n: r.residents.toLocaleString(dateLocale()) })}` : ''}
                </p>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <h3 id={titleId} className="text-lg font-semibold text-balance">{t('heat.ranked')}</h3>
          <ol aria-labelledby={titleId} className="grid gap-3">
            {ranked.map((r, i) => {
              const v = valueOf(r);
              return (
                <li key={r.name} className="grid gap-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-base font-semibold text-pretty"><span className="text-muted">{i + 1}.</span> {councilLabel(r.name)}</span>
                    <span className="shrink-0 text-base font-semibold tabular-nums">{fmt(v, measure)}</span>
                  </div>
                  <div aria-hidden="true" className="h-2 rounded-full" style={{ background: 'color-mix(in srgb, var(--ink) 10%, var(--bg))' }}>
                    <div className="h-2 rounded-full" style={{ width: `${max > 0 ? Math.max(v > 0 ? 3 : 0, (v / max) * 100) : 0}%`, background: heatFill(Math.max(1, heatStep(v, max))) }} />
                  </div>
                  <p className="text-sm text-muted">
                    {t('heat.count', { n: r.count })}{r.residents ? `, ${t('heat.residents', { n: r.residents.toLocaleString(dateLocale()) })}` : ''}
                  </p>
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div className="grid justify-items-start gap-2">
        <PillButton variant="surface" onClick={download}>{t('heat.download')}</PillButton>
        <p className="text-sm text-pretty text-muted">{t('heat.downloadNote')}</p>
      </div>

      <Disclosure summary={t('heat.about')}>
        <div className="grid gap-2 pt-1 text-sm text-pretty">
          <p>{t('heat.aboutTotal', { n: total })}</p>
          {hasPopulation && <p>{t('heat.aboutResidents', { period: POPULATION_PERIOD })}</p>}
          {hasNeed && <p>{t('heat.needAbout')}</p>}
          {licences.map((l) => <p key={l.id}>{l.text}</p>)}
        </div>
      </Disclosure>
    </div>
  );
}
