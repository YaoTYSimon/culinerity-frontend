import { useId, useMemo, useState, type CSSProperties } from 'react';
import {
  COUNCIL_POPULATION,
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
import { buildDataLicences } from '../content/dataLicences';
import { Disclosure } from './Disclosure';
import { PillButton } from './PillButton';

interface Props {
  now: Date;
  /** Checked places; defaults to the bundled list. */
  places?: ReadonlyArray<Place>;
  /** Residents per council; defaults to the ABS figures. Pass `{}` to see counts only. */
  population?: Readonly<Record<string, number>>;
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
export function FoodAccessHeatmap({ now, places = placeData.places, population = COUNCIL_POPULATION }: Props) {
  const rows = useMemo(() => countByCouncil(runningPlaces([...places], iso(now)), population), [places, population, now]);
  const hasPopulation = rows.every((r) => r.per10k !== null);
  const [picked, setPicked] = useState<AccessMeasure>('per10k');
  const measure: AccessMeasure = hasPopulation ? picked : 'count';
  const ranked = useMemo(() => rankAccess(rows, measure), [rows, measure]);
  const valueOf = (r: CouncilAccess) => (measure === 'count' ? r.count : r.per10k ?? 0);
  const max = Math.max(0, ...rows.map(valueOf));
  const byName = new Map(rows.map((r) => [r.name, r]));
  const total = rows.reduce((s, r) => s + r.count, 0);
  const unit = measure === 'count' ? 'places' : 'places per 10,000 residents';
  const titleId = useId();
  const licences = buildDataLicences(null).filter((l) => l.id === 'vicmap-lga' || l.id === 'abs-erp');

  const legend = [0, 1, 2, 3, 4].map((s) => {
    const hi = (max * s) / 4;
    return { s, text: s === 0 ? 'None' : `up to ${fmt(measure === 'count' ? Math.ceil(hi) : hi, measure)}` };
  });
  const summary = `Map of Greater Melbourne councils shaded by ${unit}. ${ranked[0] ? `Most: ${councilLabel(ranked[0].name)}, ${fmt(valueOf(ranked[0]), measure)}.` : ''} The ranked list below has every figure.`;

  return (
    <div className="grid gap-4">
      <p className="text-base text-pretty">
        Places we have checked, not all provision. Councils with fewer checked places may still have plenty of help.
      </p>

      {hasPopulation && (
        <div role="group" aria-label="Measure" className="flex flex-wrap gap-2">
          <PillButton variant={measure === 'per10k' ? 'primary' : 'surface'} aria-pressed={measure === 'per10k'} onClick={() => setPicked('per10k')}>Per 10,000 residents</PillButton>
          <PillButton variant={measure === 'count' ? 'primary' : 'surface'} aria-pressed={measure === 'count'} onClick={() => setPicked('count')}>Places</PillButton>
        </div>
      )}
      {!hasPopulation && <p className="text-sm text-pretty text-muted">Counts only. No population figure for these councils.</p>}

      <svg
        role="img"
        aria-label={summary}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        className="mx-auto block h-auto w-full max-w-[640px]"
        style={{ '--map-land': 'light-dark(color-mix(in srgb, var(--ink) 5%, var(--bg)), var(--bg))' } as CSSProperties}
      >
        {MAP_COUNCILS.map((c, i) => {
          const r = c.core ? byName.get(c.name) : undefined;
          const fill = r ? heatFill(heatStep(valueOf(r), max)) : 'var(--map-land)';
          return <path key={i} d={c.d} fillRule="evenodd" style={{ fill }} stroke="var(--bg)" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />;
        })}
        {rows.map((r) => {
          const a = ANCHORS.get(r.name);
          if (!a) return null;
          const text = fmt(valueOf(r), measure);
          const w = 16 + text.length * 14;
          return (
            <g key={r.name} aria-hidden="true">
              <rect x={a.x - w / 2} y={a.y - 14} width={w} height={28} rx={14} style={{ fill: 'var(--bg)' }} />
              <text x={a.x} y={a.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize={22} fontWeight={600} style={{ fill: 'var(--ink)' }}>{text}</text>
            </g>
          );
        })}
      </svg>

      <ul aria-label="Legend" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {legend.map((l) => (
          <li key={l.s} className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block size-4 rounded-full" style={{ background: heatFill(l.s) }} />
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-pretty text-muted">Stronger colour means more. The number on each area is the figure in the list.</p>

      <h3 id={titleId} className="text-lg font-semibold text-balance">Ranked, most first</h3>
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
                {r.count} {r.count === 1 ? 'place' : 'places'}{r.residents ? `, ${r.residents.toLocaleString('en-AU')} residents` : ''}
              </p>
            </li>
          );
        })}
      </ol>

      <Disclosure summary="About these figures">
        <div className="grid gap-2 pt-1 text-sm text-pretty">
          <p>{total} checked places: food relief, community meals, markets, grocers and co-ops. Takeaways, cafes and restaurants are not counted. Each is placed in the council its coordinates fall in.</p>
          {hasPopulation && <p>Residents are the ABS estimate at {POPULATION_PERIOD}. Visitors and workers are not counted, so the City of Melbourne can read low.</p>}
          {licences.map((l) => <p key={l.id}>{l.text}</p>)}
        </div>
      </Disclosure>
    </div>
  );
}
