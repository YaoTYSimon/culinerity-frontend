import type { ComponentProps, MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { PillButton } from './PillButton';

/**
 * "Show more" under a list. When the last rows arrive the button goes, and the focus would fall to the top of the page,
 * so it moves to the first row that was just added instead.
 */
export function ShowMore({ onMore, ...props }: Omit<ComponentProps<typeof PillButton>, 'onClick'> & { onMore: () => void }) {
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const around = button.parentElement;
    const before = new Set(around?.querySelectorAll('li'));
    flushSync(onMore);
    if (button.isConnected) return;
    const row = [...(around?.querySelectorAll('li') ?? [])].find((li) => !before.has(li));
    if (!row) return;
    const target = row.hasAttribute('tabindex') ? row : (row.querySelector<HTMLElement>('a[href], button') ?? row);
    if (target === row && !row.hasAttribute('tabindex')) row.tabIndex = -1;
    target.focus();
  };
  return <PillButton variant="surface" {...props} onClick={click} />;
}
