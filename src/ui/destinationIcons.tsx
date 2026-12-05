import type { ReactNode } from 'react';
import { BudgetIcon, CookIcon, HomeIcon, NearbyIcon } from './dockIcons';
import { GROUP_ICONS } from './menuIcons';
import type { NavTarget } from './views';

/** Simple 24-grid stroke glyphs, currentColor, round caps, decorative. The big round buttons carry them. */
export function Glyph({ d, circle }: { d: string; circle?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="shrink-0">
      {circle && <circle cx="12" cy="12" r="9" />}
      <path d={d} />
    </svg>
  );
}

const Big = (Icon: () => ReactNode) => () => (
  <span className="inline-grid size-7 place-items-center [&>svg]:size-7">
    <Icon />
  </span>
);

/** One icon per destination, reusing the dock and menu icons where they fit. */
export const DEST_ICONS: Record<Exclude<NavTarget, 'accessibility'>, () => ReactNode> = {
  home: Big(HomeIcon),
  nearby: Big(NearbyIcon),
  budget: Big(BudgetIcon),
  cook: Big(CookIcon),
  homedishes: () => <Glyph d="M3 12h18a9 9 0 01-18 0zM8 8.5c1.5-1 2.5 1 4 0s2.5 1 4 0" />,
  food: Big(GROUP_ICONS.about),
  swaps: () => <Glyph d="M4 8h13l-3-3M20 16H7l3 3" />,
  checkin: () => <Glyph circle d="M8 12.5l2.7 2.7L16 9.5" />,
  week: () => <Glyph d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />,
  whatif: () => <Glyph circle d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17v.01" />,
  payday: () => <Glyph circle d="M12 6.5v5.5l3.5 2M12 3v1.5M21 12h-1.5M12 21v-1.5M3 12h1.5" />,
  tradeoffs: () => <Glyph d="M12 4v16M5 20h14M5 8h14M5 8l-2.5 6a3 3 0 005 0zM19 8l-2.5 6a3 3 0 005 0z" />,
  prices: () => <Glyph d="M3 12V4h8l10 10-8 8zM7.5 8.5v.01" />,
  pantry: () => <Glyph d="M8 3h8v3H8zM6 6h12v14H6zM6 11h12" />,
  meals: () => <Glyph d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z" />,
  foodsafety: () => <Glyph d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2.2 2.2L15.5 10" />,
  support: () => <Glyph d="M4 10h16l-2 9H6zM9 10l3-6 3 6M12 13v3" />,
  welcome: () => <Glyph circle d="M8.5 14a4 4 0 007 0M9 9.5v.01M15 9.5v.01" />,
  policy: () => <Glyph d="M7 3h8l4 4v14H7zM14 3v5h5M10 13h6M10 17h6" />,
  number: Big(HomeIcon),
};

/** Round-button glyphs for actions that are not destinations. */
export const ACTION_ICONS = {
  add: () => <Glyph d="M5 12h14M12 5v14" />,
  yes: () => <Glyph circle d="M8 12.5l2.7 2.7L16 9.5" />,
  no: () => <Glyph circle d="M9 9l6 6M15 9l-6 6" />,
  save: () => <Glyph d="M5 12.5l4.5 4.5L19 7.5" />,
};

/** Five answer levels as four bars, `level` of them filled (0 to 4): the check-in's "how often" answers. */
export function LevelIcon({ level }: { level: number }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false" className="shrink-0" strokeWidth="3" strokeLinecap="round">
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${5 + i * 5} 19v${-(4 + i * 3)}`} stroke="currentColor" opacity={i < level ? 1 : 0.25} />
      ))}
    </svg>
  );
}
