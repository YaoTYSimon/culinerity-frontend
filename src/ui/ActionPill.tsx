import type { ComponentProps, ReactNode } from 'react';

interface Props extends Omit<ComponentProps<'button'>, 'children'> {
  /** The large round icon. It leads; the words are secondary. Decorative (the label names the button). */
  icon: ReactNode;
  /** 'primary' fills the pill with the accent colour; 'surface' is the quieter pill. */
  tone?: 'primary' | 'surface';
  children: ReactNode;
}

/**
 * A primary action drawn image-first: one round pill holding a large round icon at its start and the label
 * after it. Round shapes only, no border or shadow. The start is the right-hand side in a right-to-left
 * language, so the layout mirrors by itself (logical padding, flex order).
 */
export function ActionPill({ icon, tone = 'surface', type = 'button', className = '', children, ...rest }: Props) {
  return (
    <button
      type={type}
      data-tone={tone}
      className={`focus-ring motion-colors flex min-h-[76px] w-full items-center gap-4 rounded-full p-2 pe-6 text-start text-base font-semibold ${tone === 'primary' ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'} disabled:opacity-60 ${className}`}
      {...rest}
    >
      <span aria-hidden="true" className="grid size-[60px] shrink-0 place-items-center rounded-full bg-bg text-ink [&>svg]:size-7">
        {icon}
      </span>
      <span className="min-w-0 text-pretty">{children}</span>
    </button>
  );
}
