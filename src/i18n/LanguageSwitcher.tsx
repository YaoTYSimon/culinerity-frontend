import { useEffect, useId, useRef, useState } from 'react';
import { LANGUAGES, isSpeakerChecked, translate } from '@culinerity/core';
import { useI18n } from './I18nProvider';

const Globe = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z" />
  </svg>
);

/**
 * A round pill with a globe and the current language in its own script. It opens a panel of round pills, one
 * per language, each written in its own script. The panel drops over the page like the Menu's (it is placed
 * against the nearest positioned ancestor, the header). Escape or a tap outside closes it.
 */
export function LanguageSwitcher({ open: controlled, onOpenChange }: { open?: boolean; onOpenChange?: (open: boolean) => void } = {}) {
  const { lang, language, setLang, t } = useI18n();
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  return (
    <div
      ref={root}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`${t('lang.switcher')}: ${language.native}`}
        onClick={() => setOpen(!open)}
        className="focus-ring motion-colors inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm font-semibold text-ink"
      >
        <Globe />
        <span lang={language.tag} dir={language.dir}>{language.native}</span>
      </button>
      {open && (
        <div id={panelId} role="group" aria-label={t('lang.choose')} className="absolute inset-x-0 top-full z-30 grid gap-2 bg-surface px-4 pb-4 pt-1">
          <ul className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <li key={l.code}>
                <button
                  type="button"
                  lang={l.tag}
                  dir={l.dir}
                  aria-pressed={l.code === lang}
                  onClick={() => {
                    setLang(l.code);
                    setOpen(false);
                    button.current?.focus();
                  }}
                  className={`focus-ring motion-colors inline-flex min-h-11 items-center rounded-full px-5 text-base font-semibold ${l.code === lang ? 'bg-accent text-accent-ink' : 'bg-bg text-ink'}`}
                >
                  {l.native}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** "Draft, not yet checked by a speaker" (or "Checked by a speaker on DATE" once a role and date are recorded), in the language and in English, under the switcher. */
export function DraftNote() {
  const { language, loadFailed, t } = useI18n();
  const failed = loadFailed && <p role="alert" className="px-4 pb-2 text-sm font-semibold text-pretty">{t('lang.loadFailed')}</p>;
  if (language.code === 'en') return failed || null;
  if (isSpeakerChecked(language)) {
    return (
      <>
      {failed}
      <div role="note" className="grid gap-0.5 px-4 pb-2 text-xs text-pretty text-muted">
        <p lang="en" dir="ltr" className="justify-self-start">Checked by a speaker on {language.reviewedOn}</p>
      </div>
      </>
    );
  }
  return (
    <>
      {failed}
      <div role="note" className="grid gap-0.5 px-4 pb-2 text-xs text-pretty text-muted">
        <p lang={language.tag} dir={language.dir}>{t('lang.draft')}</p>
        <p lang="en" dir="ltr" className="justify-self-start">{translate('en', 'lang.draft')}</p>
      </div>
    </>
  );
}
