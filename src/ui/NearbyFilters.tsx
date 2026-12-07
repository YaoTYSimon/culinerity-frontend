import { useId, useRef, useState, type ReactNode } from 'react';
import { FILTER_GROUPS, hasActiveFilters, toggleFilter, type DietTag, type FilterGroupId, type PlaceFilters, type PlaceKind, type PriceGroup, type TypeFilter } from '@culinerity/core';
import { keyOf, useT } from '../i18n/I18nProvider';
import { PillButton } from './PillButton';
import { DietModeSwitch } from './NearbyViewSwitch';
import { KindGlyph } from './placeIcons';
import { PriceMarkIcon } from './priceMarks';

interface Props {
  value: PlaceFilters;
  onChange: (next: PlaceFilters) => void;
  onClear: () => void;
  /** The result count; sits beside the Clear pill. */
  status: ReactNode;
  /** The diets in the person's own food rules (read on the device); empty when My food has none. */
  myDiet?: DietTag[];
  /** Which groups the panel offers; every one by default. A list that has only some of the data offers only those. */
  groups?: readonly FilterGroupId[];
  /** Which kinds of place the Type group offers; every one by default. */
  types?: readonly TypeFilter[];
}

/** The place kind whose glyph stands for each Type filter. */
const TYPE_KIND: Record<string, PlaceKind> = { market: 'market', grocer: 'grocer', relief: 'food-relief', meal: 'community-meal', eatery: 'cafe-restaurant' };

const isOn = (f: PlaceFilters, group: FilterGroupId, value: string): boolean => {
  switch (group) {
    case 'type': return (f.type as string[]).includes(value);
    case 'price': return f.price.includes(value as PriceGroup);
    case 'food': return (f.food as string[]).includes(value);
    case 'access': return (f.access as string[]).includes(value);
    case 'diet': return (f.diet as string[]).includes(value);
    case 'checked': return f.checkedOnly;
  }
};

/**
 * A round Filters pill (with a count of what is on) opens groups of toggle pills in place; closed, the active ones show as removable pills.
 * Groups of toggle pills. Each is a native checkbox (Space toggles) drawn as a round pill; a pill that is on also gets a check
 * and bolder text. Picks within a group are OR, groups are AND, and a group with nothing picked limits nothing.
 */
export function NearbyFilters({ value, onChange, onClear, status, myDiet = [], groups, types }: Props) {
  const offered = (groups ? FILTER_GROUPS.filter((g) => groups.includes(g.id)) : FILTER_GROUPS)
    .map((g) => (g.id === 'type' && types ? { ...g, options: g.options.filter((o) => (types as readonly string[]).includes(o.value)) } : g));
  const t = useT();
  const optionLabel = (group: string, v: string) => t(keyOf(group === 'price' ? 'price.group' : `filter.${group}`, v));
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const active = hasActiveFilters(value);
  // Price is already visible as its own row of pills, so it adds nothing to the count or the removable pills.
  const on = offered.filter((g) => g.id !== 'price').flatMap((g) => g.options.filter((o) => isOn(value, g.id, o.value)).map((o) => ({ group: g.id, ...o })));
  const dietMode = value.diet.length > 1 && <DietModeSwitch all={value.dietAll} onChange={(dietAll) => onChange({ ...value, dietAll })} />;
  const clear = () => {
    onClear();
    queueMicrotask(() => (open ? root.current?.querySelector<HTMLElement>('input') : trigger.current)?.focus());
  };
  return (
    <div
      ref={root}
      className="grid gap-3"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <button
          ref={trigger}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="focus-ring motion-colors inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-5 text-base font-semibold text-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M2 4.5h12M2 11.5h12" />
            <circle cx="10.5" cy="4.5" r="1.8" fill="var(--color-surface)" />
            <circle cx="5.5" cy="11.5" r="1.8" fill="var(--color-surface)" />
          </svg>
          {t('filter.filters')}
          {on.length > 0 && (
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-ink">{on.length}</span>
          )}
        </button>
        {status}
        {active && <PillButton variant="surface" onClick={clear}>{t('filter.clear')}</PillButton>}
      </div>
      {!open && on.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {on.map((o) => (
            <button
              key={`${o.group}-${o.value}`}
              type="button"
              aria-label={t('filter.remove', { label: optionLabel(o.group, o.value) })}
              onClick={() => {
                onChange(toggleFilter(value, o.group, o.value));
                queueMicrotask(() => trigger.current?.focus());
              }}
              className="focus-ring motion-colors inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-base font-bold text-accent-ink"
            >
              {optionLabel(o.group, o.value)}
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          ))}
        </div>
      )}
      {!open && dietMode}
      {open && (
        <div id={panelId} className="grid gap-3">
          {offered.map((g) => (
            <fieldset key={g.id} className="m-0 grid min-w-0 gap-1 border-0 p-0">
              <legend className="mb-1 p-0 text-xs font-semibold text-muted">{t(keyOf('filter', g.id))}</legend>
              <div className={g.id === 'type' ? 'flex flex-wrap gap-x-3 gap-y-4' : 'flex flex-wrap gap-2'}>
                {g.options.map((o) => {
                  const checked = isOn(value, g.id, o.value);
                  if (g.id === 'type') {
                    // Kinds of place lead with a large round icon; the name sits under it.
                    return (
                      <label key={o.value} className="group relative flex min-h-11 w-[88px] cursor-pointer flex-col items-center gap-1.5 text-center text-sm font-medium leading-tight text-ink">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onChange(toggleFilter(value, g.id, o.value))}
                          className="absolute inset-0 size-full cursor-pointer opacity-0"
                        />
                        <span
                          aria-hidden="true"
                          className="motion-colors grid size-16 place-items-center rounded-full bg-surface group-has-checked:bg-accent group-has-checked:text-accent-ink group-has-focus-visible:ring-2 group-has-focus-visible:ring-ink group-has-focus-visible:ring-offset-2 group-has-focus-visible:ring-offset-bg [&>svg]:size-8"
                        >
                          <KindGlyph kind={TYPE_KIND[o.value]} />
                        </span>
                        <span className={`text-balance ${checked ? 'font-bold' : ''}`}>{optionLabel(g.id, o.value)}</span>
                      </label>
                    );
                  }
                  return (
                    <label
                      key={o.value}
                      className="motion-colors relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-surface px-4 text-base font-medium text-ink has-checked:bg-accent has-checked:font-bold has-checked:text-accent-ink has-focus-visible:ring-2 has-focus-visible:ring-ink"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onChange(toggleFilter(value, g.id, o.value))}
                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                      {checked && (
                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 8.5l3.2 3L13 4.5" />
                        </svg>
                      )}
                      {g.id === 'price' && <PriceMarkIcon group={o.value as PriceGroup} plain={checked} />}
                      {optionLabel(g.id, o.value)}
                    </label>
                  );
                })}
                {g.id === 'diet' && myDiet.length > 0 && (
                  <PillButton variant="text" onClick={() => onChange({ ...value, diet: [...myDiet] })}>{t('diet.myRules')}</PillButton>
                )}
              </div>
              {g.id === 'diet' && dietMode && <div className="mt-1">{dietMode}</div>}
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
