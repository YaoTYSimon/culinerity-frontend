import type { MessageKey } from '@culinerity/core';
import { useI18n, type TFunction } from '../i18n/I18nProvider';
import { listNames } from '../i18n/labels';

interface Props {
  /** Seven flags, Monday first: true when that day has at least one meal. */
  days: boolean[];
  /** 0 for Monday to 6 for Sunday. */
  todayIndex: number;
}

const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const SIZE = 240;
const CENTRE = SIZE / 2;
const ORBIT = 88;
const DOT = 19;

/** What a screen reader hears instead of the picture. */
export function ringLabel(t: TFunction, lang: string, days: boolean[]): string {
  const on = NAMES.map((_, i) => i).filter((i) => days[i]).map((i) => t(`day.${i}` as MessageKey));
  return t('meals.ring', { state: on.length === 0 ? t('meals.ringNone') : t('meals.ringOn', { days: listNames(on, lang) }) });
}

/** Seven round dots in a ring on a plate, Monday at the top and going clockwise. Filled means a meal that day; an empty day has a visible ring (muted against the plate, 3:1 or better); today has an extra outer ring. */
export function WeekRing({ days, todayIndex }: Props) {
  const { t, language } = useI18n();
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="220" height="220" role="img" aria-label={ringLabel(t, language.tag, days)} className="max-w-full">
      <circle cx={CENTRE} cy={CENTRE} r="118" className="fill-surface" />
      <circle cx={CENTRE} cy={CENTRE} r="58" className="fill-bg" />
      <g aria-hidden="true">
        {NAMES.map((name, i) => {
          const angle = (i / NAMES.length) * 2 * Math.PI - Math.PI / 2;
          const x = CENTRE + ORBIT * Math.cos(angle);
          const y = CENTRE + ORBIT * Math.sin(angle);
          const filled = days[i] === true;
          return (
            <g key={name}>
              <circle
                data-day={i} data-filled={filled} cx={x} cy={y} r={DOT}
                strokeWidth={filled ? 0 : 2.5}
                className={filled ? 'fill-ink' : 'fill-bg stroke-muted'}
              />
              {i === todayIndex && (
                <circle data-today={i} cx={x} cy={y} r={DOT + 5} fill="none" strokeWidth="3" className="stroke-ink" />
              )}
              <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="700" className={filled ? 'fill-bg' : 'fill-ink'}>
                {t(`day.initial.${i}` as MessageKey)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
