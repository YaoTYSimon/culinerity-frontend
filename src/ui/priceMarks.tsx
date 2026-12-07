import { PRICE_GROUPS, type DietTag, type MapDot, type PriceGroup, type PriceInfo } from '@culinerity/core';
import { keyOf, useT } from '../i18n/I18nProvider';
import { DietGlyph } from './placeIcons';

/*
 * A price group is always a colour, a shape and a word. The data tier is how the shape is drawn: filled (checked by
 * us), outline (not checked), outline with a centre dot (council census). One set of shapes for the list and the map.
 */
export type MarkTier = MapDot['tier'];

const STAR = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
  const a = (Math.PI * i) / 5 - Math.PI / 2;
  const k = i % 2 ? 0.55 : 1.3;
  return [Math.cos(a) * k, Math.sin(a) * k];
});
/** Corners in radii around the centre; `budget` is a circle and is drawn with arcs. */
const CORNERS: Record<Exclude<PriceGroup, 'budget'>, number[][]> = {
  support: [[-0.4, -1.15], [0.4, -1.15], [0.4, -0.4], [1.15, -0.4], [1.15, 0.4], [0.4, 0.4], [0.4, 1.15], [-0.4, 1.15], [-0.4, 0.4], [-1.15, 0.4], [-1.15, -0.4], [-0.4, -0.4]],
  chain: [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]],
  mid: [[0, -1.2], [1.2, 0.9], [-1.2, 0.9]],
  high: STAR,
  unknown: [[-1.1, -0.5], [1.1, -0.5], [1.1, 0.5], [-1.1, 0.5]],
};

/** The outline of a group's mark, of radius `r` around (x, y). */
export function priceShape(group: PriceGroup, x: number, y: number, r: number): string {
  if (group === 'budget') return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  return `${CORNERS[group].map(([dx, dy], i) => `${i ? 'L' : 'M'}${x + dx * r} ${y + dy * r}`).join('')}Z`;
}

export const PRICE_TEXT: Record<PriceGroup, string> = {
  support: 'text-price-support', budget: 'text-price-budget', chain: 'text-price-chain',
  mid: 'text-price-mid', high: 'text-price-high', unknown: 'text-price-unknown',
};

/** The mark beside a word; decoration, so the word carries the meaning. `plain` takes the text colour around it. */
export function PriceMarkIcon({ group, tier = 'checked', plain }: { group: PriceGroup; tier?: MarkTier; plain?: boolean }) {
  const filled = tier === 'checked';
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" data-price={group} data-tier={tier} className={`size-4 shrink-0 ${plain ? '' : PRICE_TEXT[group]}`}>
      <path d={priceShape(group, 12, 12, 8)} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? 1 : 2.2} strokeLinejoin="round" />
      {tier === 'register' && <circle cx={12} cy={12} r={2.4} fill="currentColor" />}
    </svg>
  );
}

/**
 * "[mark] Mid-range  Typical, not checked". A food support place with a stated price also says free or low cost. A
 * checked one says no more than that: it is support because of what the place is, so there is no price to call
 * typical. A not-checked one keeps the phrase, which on the map is its only worded caveat.
 */
export function PriceLine({ info, tier = 'checked', cost }: { info: PriceInfo; tier?: MarkTier; cost?: 'free' | 'low' }) {
  const t = useT();
  const how = info.evidence !== 'none' && !(info.group === 'support' && tier === 'checked');
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
      <span className={`inline-flex items-center gap-1.5 font-bold ${PRICE_TEXT[info.group]}`}>
        <PriceMarkIcon group={info.group} tier={tier} />
        <span>{t(keyOf('price.group', info.group))}</span>
      </span>
      {cost && <span className="font-semibold">{t(cost === 'free' ? 'price.free' : 'price.lowCost')}</span>}
      {how && <span className="text-muted">{t(keyOf('price.from', info.evidence))}</span>}
    </p>
  );
}

/** What only the venue's name says. Never worded as certification, and kept apart from what its page states. */
export function DietNamed({ tags }: { tags: DietTag[] }) {
  const t = useT();
  return (
    <>
      {tags.map((d) => (
        <p key={d} className="flex items-center gap-1.5 text-sm">
          <DietGlyph diet={d} />
          <span>{t(keyOf('diet.named', d))}</span>
        </p>
      ))}
    </>
  );
}

/** All six groups, cheapest first, each with its mark, word and meaning. */
export function PriceKey() {
  const t = useT();
  return (
    <div className="grid gap-1.5 text-sm">
      <ul aria-label={t('key.title')} className="grid gap-1">
        {PRICE_GROUPS.map((g) => (
          <li key={g} className="flex flex-wrap items-center gap-x-1.5">
            <PriceMarkIcon group={g} />
            <span className={`font-semibold ${PRICE_TEXT[g]}`}>{t(keyOf('price.group', g))}</span>
            <span className="text-muted">{t(keyOf('key', g))}</span>
          </li>
        ))}
      </ul>
      <p className="text-muted text-pretty">{t('key.order')}</p>
      <p className="text-muted text-pretty">{t('key.typical')}</p>
    </div>
  );
}
