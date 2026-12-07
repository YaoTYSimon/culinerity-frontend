import { useState, type ComponentType } from 'react';
import { useT } from '../i18n/I18nProvider';
import { PillButton } from './PillButton';
import { Chevron, PinGlyph } from './placeIcons';
import type { WhereToGet } from './WhereToGet';

type Props = Parameters<typeof WhereToGet>[0];
type Load = () => Promise<{ WhereToGet: ComponentType<Props> }>;

const fromBundle: Load = () => import('./WhereToGet');

/**
 * The closed "Where to get it" pill, on its own. The section behind it brings the places, registers and postcode
 * tables, so they are fetched at the first tap and not before: a search for a craving stays light. The request is
 * the same static file for everyone and goes before any place has been chosen.
 */
export function WhereToGetSlot({ load = fromBundle, ...props }: Props & { load?: Load }) {
  const t = useT();
  const [Loaded, setLoaded] = useState<ComponentType<Props> | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  if (Loaded) return <Loaded {...props} initialOpen />;
  const open = () => {
    if (state === 'loading') return;
    setState('loading');
    load().then(
      (m) => setLoaded(() => m.WhereToGet),
      () => setState('failed'),
    );
  };
  return (
    <section aria-label={t('where.title')} className="grid gap-4">
      <PillButton variant="surface" aria-expanded={false} aria-busy={state === 'loading'} onClick={open} className="min-h-12 justify-between gap-3 justify-self-start">
        <span className="inline-flex items-center gap-2"><PinGlyph />{t('where.title')}</span>
        <Chevron open={false} />
      </PillButton>
      {state === 'loading' && <p role="status" className="text-sm text-muted">{t('common.loading')}</p>}
      {state === 'failed' && <p role="alert" className="text-sm font-semibold text-pretty">{t('common.loadFailed')}</p>}
    </section>
  );
}
