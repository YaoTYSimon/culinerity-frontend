import { useT } from '../i18n/I18nProvider';
import type { OriginState } from './useOrigin';
import { INPUT_CLASS } from './formParts';
import { PillButton } from './PillButton';

const MESSAGE = { denied: 'origin.denied', unavailable: 'origin.unavailable', timeout: 'origin.timeout' } as const;

const PRECISION = { street: 'street', suburb: 'suburb', postcode: 'postcode' } as const;

interface Props {
  state: OriginState;
  /** Prefix for the field id, so two copies on a page never share one. */
  idPrefix: string;
  profileSuburb?: string;
}

/** "Use my location", a typed address, suburb or postcode matched on the device, and the calm messages for each way it can go wrong. */
export function OriginControls({ state: o, idPrefix, profileSuburb }: Props) {
  const t = useT();
  const locating = o.phase.kind === 'locating';
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const fieldId = `${idPrefix}-suburb`;
  const listId = `${idPrefix}-matches`;
  const privateId = `${idPrefix}-private`;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PillButton ref={o.locateButton} aria-disabled={locating} onClick={o.locate}>{t('origin.use')}</PillButton>
        {locating && <PillButton variant="surface" onClick={o.stopLocating}>{t('origin.cancel')}</PillButton>}
        {o.origin && <PillButton variant="text" className="-ms-3" onClick={o.clear}>{t('origin.clear')}</PillButton>}
      </div>

      <div aria-live="polite" className="empty:hidden grid justify-items-start gap-3 text-base font-semibold text-pretty">
        {locating && <p>{t('origin.finding')}</p>}
        {o.phase.kind === 'failed' && (
          <>
            <p>{t(MESSAGE[o.phase.reason])}{o.phase.reason === 'unavailable' && offline ? ` ${t('origin.offline')}` : ''}</p>
            {o.phase.reason === 'timeout' && <PillButton variant="surface" onClick={o.locate}>{t('nearby.retry')}</PillButton>}
          </>
        )}
      </div>

      <form onSubmit={o.onSubmit} className="grid gap-2">
        <label htmlFor={fieldId} className="text-sm font-semibold text-muted">{t('origin.label')}</label>
        <div className="flex flex-wrap gap-2">
          <input
            id={fieldId}
            ref={o.field}
            type="text"
            role="combobox"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-autocomplete="list"
            aria-expanded={o.listOpen}
            aria-controls={listId}
            aria-activedescendant={o.listOpen && o.active >= 0 ? `${listId}-${o.active}` : undefined}
            aria-describedby={privateId}
            value={o.typed}
            onFocus={o.wantStreets}
            onChange={(e) => o.onType(e.target.value)}
            onKeyDown={o.onKeyDown}
            onBlur={() => o.setOpen(false)}
            // At large text sizes the button drops below rather than squeeze what has been typed.
            className={INPUT_CLASS.replace('min-w-0 w-full', 'w-0 min-w-32 flex-1')}
          />
          <PillButton type="submit" variant="surface" className="shrink-0">{t('origin.useThis')}</PillButton>
        </div>
        <p id={privateId} className="flex items-center gap-2 text-sm text-muted">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 shrink-0"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3" /></svg>
          {t('origin.private')}
        </p>
        {o.listOpen && (
          <ul id={listId} role="listbox" aria-label={t('origin.matches')} className="grid gap-1">
            {o.options.map((m, i) => (
              <li
                key={`${m.label}-${m.precision}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === o.active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => o.choose(m)}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-full px-5 text-base font-semibold ${i === o.active ? 'bg-surface' : ''}`}
              >
                <span>{m.label}</span>{' '}
                <span className="shrink-0 text-sm font-normal text-muted">{PRECISION[m.precision]}</span>
              </li>
            ))}
          </ul>
        )}
        {o.typed !== '' && o.typed === profileSuburb && !o.used && (
          <p className="text-sm text-muted">{t('origin.pressUse')}</p>
        )}
        <div aria-live="polite" className="empty:hidden grid gap-2 text-base text-pretty">
          {o.noMatch && <p className="font-semibold">{t('origin.noMatch')}</p>}
          {o.note && <p className="font-semibold">{t(o.note)}</p>}
          {o.listOpen && !o.noMatch && <p className="text-sm text-muted">{t('origin.matchCount', { n: o.options.length })}</p>}
        </div>
      </form>
    </>
  );
}
