import type { OriginState } from './useOrigin';
import { INPUT_CLASS } from './formParts';
import { PillButton } from './PillButton';

const MESSAGE = {
  denied: 'Location is off for this site. You can type a suburb instead, or turn it on in your browser settings.',
  unavailable: "We couldn't work out where you are. Type a suburb instead.",
  timeout: 'That took too long. Try again, or type a suburb.',
} as const;

const PRECISION = { street: 'street', suburb: 'suburb', postcode: 'postcode' } as const;

interface Props {
  state: OriginState;
  /** Prefix for the field id, so two copies on a page never share one. */
  idPrefix: string;
  profileSuburb?: string;
}

/** "Use my location", a typed address, suburb or postcode matched on the device, and the calm messages for each way it can go wrong. */
export function OriginControls({ state: o, idPrefix, profileSuburb }: Props) {
  const locating = o.phase.kind === 'locating';
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const fieldId = `${idPrefix}-suburb`;
  const listId = `${idPrefix}-matches`;
  const privateId = `${idPrefix}-private`;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PillButton ref={o.locateButton} aria-disabled={locating} onClick={o.locate}>Use my location</PillButton>
        {locating && <PillButton variant="surface" onClick={o.stopLocating}>Cancel</PillButton>}
        {o.origin && <PillButton variant="text" className="-ml-3" onClick={o.clear}>Clear my location</PillButton>}
      </div>

      <div aria-live="polite" className="empty:hidden grid justify-items-start gap-3 text-base font-semibold text-pretty">
        {locating && <p>Finding you…</p>}
        {o.phase.kind === 'failed' && (
          <>
            <p>{MESSAGE[o.phase.reason]}{o.phase.reason === 'unavailable' && offline ? ' You also look to be offline; the list still works.' : ''}</p>
            {o.phase.reason === 'timeout' && <PillButton variant="surface" onClick={o.locate}>Try again</PillButton>}
          </>
        )}
      </div>

      <form onSubmit={o.onSubmit} className="grid gap-2">
        <label htmlFor={fieldId} className="text-sm font-semibold text-muted">Your address or suburb</label>
        <div className="flex gap-2">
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
            className={INPUT_CLASS}
          />
          <PillButton type="submit" variant="surface" className="shrink-0">Use this</PillButton>
        </div>
        <p id={privateId} className="flex items-center gap-2 text-sm text-muted">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 shrink-0"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3" /></svg>
          Stays on this device
        </p>
        {o.listOpen && (
          <ul id={listId} role="listbox" aria-label="Matches" className="grid gap-1">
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
          <p className="text-sm text-muted">Press Use this to see places near it.</p>
        )}
        <div aria-live="polite" className="empty:hidden grid gap-2 text-base text-pretty">
          {o.noMatch && <p className="font-semibold">We don't have that suburb yet. Try one nearby.</p>}
          {o.note && <p className="font-semibold">{o.note}</p>}
          {o.listOpen && !o.noMatch && <p className="text-sm text-muted">{o.options.length === 1 ? '1 match' : `${o.options.length} matches`}</p>}
        </div>
      </form>
    </>
  );
}
