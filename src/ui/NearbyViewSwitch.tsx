import type { ReactNode } from 'react';
import type { MessageKey } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';

export type NearbyMode = 'list' | 'map';
export type NearbySort = 'nearest' | 'cheapest';

const ICON = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className: 'size-5 shrink-0' } as const;

interface Option<T> {
  value: T;
  label: MessageKey;
  icon?: ReactNode;
}

const VIEWS: Option<NearbyMode>[] = [
  { value: 'list', label: 'nearby.list', icon: <svg viewBox="0 0 24 24" {...ICON}><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg> },
  { value: 'map', label: 'nearby.map', icon: <svg viewBox="0 0 24 24" {...ICON}><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg> },
];
const DIET_MODES: Option<'any' | 'all'>[] = [{ value: 'any', label: 'diet.any' }, { value: 'all', label: 'diet.allOf' }];
const SORTS: Option<NearbySort>[] = [{ value: 'nearest', label: 'sort.nearest' }, { value: 'cheapest', label: 'sort.cheapest' }];

/** Round pills that are a native radio group, so the arrow keys and a screen reader's "1 of 2" come free. */
function PillRadios<T extends string>({ name, label, options, value, onChange }: { name: string; label: string; options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  const t = useT();
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label
          key={o.value}
          className={`motion-colors inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink ${value === o.value ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'}`}
        >
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
          {o.icon}
          {t(o.label)}
        </label>
      ))}
    </div>
  );
}

export function NearbyViewSwitch({ value, onChange }: { value: NearbyMode; onChange: (v: NearbyMode) => void }) {
  const t = useT();
  return <PillRadios name="nearby-view" label={t('nearby.showAs')} options={VIEWS} value={value} onChange={onChange} />;
}

export function NearbySortSwitch({ value, onChange }: { value: NearbySort; onChange: (v: NearbySort) => void }) {
  const t = useT();
  return <PillRadios name="nearby-sort" label={t('sort.label')} options={SORTS} value={value} onChange={onChange} />;
}

/** With two or more diets picked: any of them, or all of them. */
export function DietModeSwitch({ all, onChange }: { all: boolean; onChange: (all: boolean) => void }) {
  const t = useT();
  return <PillRadios name="nearby-diet-mode" label={t('diet.mode')} options={DIET_MODES} value={all ? 'all' : 'any'} onChange={(v) => onChange(v === 'all')} />;
}
