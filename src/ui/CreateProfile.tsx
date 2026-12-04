import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { THEME_IDS, validateName, validatePassword, type ThemeId } from '@culinerity/core';
import { authText } from '../i18n/authText';
import { useT } from '../i18n/I18nProvider';
import type { MessageKey } from '@culinerity/core';
import { supportsPasscode } from '../auth/uuid';
import { useAuth } from '../auth/useAuth';
import { LocalProfileStore } from '../storage/localProfileStore';
import { AVATAR_COLOURS, THEME_TOKENS } from '../theme/tokens';
import { Avatar } from './Avatar';
import { FocusHeading } from './FocusHeading';
import { INPUT_CLASS, Live } from './formParts';
import { PillButton } from './PillButton';

interface Props {
  /** Called once the profile exists and is signed in. */
  onDone: () => void;
  /** Shows a Cancel button and handles Escape. Omit where there is nothing to go back to. */
  onCancel?: () => void;
  /** Reads the guest profile to decide whether to offer the data choice. Defaults to the device's guest key. */
  readGuestProfile?: () => Record<string, unknown>;
}

const defaultReadGuest = (): Record<string, unknown> => ({ ...new LocalProfileStore().load() });

/** Only a guest who has saved something (more than having seen the welcome page) gets the data choice. */
const hasGuestData = (p: Record<string, unknown>): boolean => Object.keys(p).some((k) => k !== 'welcomeSeen');

/** Name, optional password, avatar colour, and (only if there is guest data) where to start from. */
export function CreateProfile({ onDone, onCancel, readGuestProfile = defaultReadGuest }: Props) {
  const { create, signIn, signOut, showNote, status } = useAuth();
  const t = useT();
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [again, setAgain] = useState('');
  const [colour, setColour] = useState<ThemeId>(THEME_IDS[0]);
  const [useCurrent, setUseCurrent] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const busyRef = useRef(false);
  const canLock = useMemo(supportsPasscode, []);
  const guestHasData = useMemo(() => {
    try {
      return hasGuestData(readGuestProfile());
    } catch {
      return false;
    }
  }, [readGuestProfile]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busyRef.current || created) return;
    const n = validateName(name);
    if (!n.ok) return setMessage(authText(t, n.reason ?? 'Please enter a name.'));
    const wantsLock = canLock && (passcode !== '' || again !== '');
    if (wantsLock) {
      const p = validatePassword(passcode);
      if (!p.ok) return setMessage(authText(t, p.reason ?? 'Use 6 to 64 characters.'));
      if (passcode !== again) return setMessage(t('auth.noMatch'));
    }
    const code = wantsLock ? passcode : undefined;
    busyRef.current = true;
    setBusy(true);
    setMessage('');
    try {
      const migrated = guestHasData && useCurrent;
      const r = await create({
        name: n.value,
        colour,
        passcode: code,
        migrateGuestData: migrated,
      });
      if (!r.ok) {
        setMessage(authText(t, r.message));
        return;
      }
      // The password is not kept past this call, in state or anywhere else.
      setPasscode('');
      setAgain('');
      const s = await signIn(r.account.id, code);
      if (s.ok) {
        onDone();
      } else if (status === 'guest' && migrated) {
        // The guest data now lives in the new profile. Leave the guest app (which still holds a copy in
        // memory and would write it back to the guest key) for the sign-in screen.
        showNote(t('auth.savedNotSignedIn'));
        signOut();
      } else {
        setCreated(true);
        setMessage(t('auth.savedNotSignedIn'));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  // Radio buttons: arrows move the choice (and focus) between the two options.
  const onRadioKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const next = !useCurrent;
    setUseCurrent(next);
    const radios = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    radios?.[next ? 0 : 1]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && onCancel) onCancel();
  };

  return (
    <form onSubmit={submit} onKeyDown={onKeyDown} className="grid gap-6 pb-4 pt-2" noValidate>
      <FocusHeading>{t('auth.create.title')}</FocusHeading>

      <div className="grid gap-2">
        <label htmlFor="create-name" className="text-base font-semibold">
          {t('auth.name')}
        </label>
        <input
          id="create-name"
          name="culinerity-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          aria-describedby="create-name-help"
          className={INPUT_CLASS}
        />
        <p id="create-name-help" className="px-2 text-[13px] text-pretty text-muted">
          {t('auth.nameHelp')}
        </p>
      </div>

      <div role="group" aria-labelledby="create-colour" className="grid gap-3">
        <p id="create-colour" className="text-base font-semibold">
          {t('auth.avatarColour')}
        </p>
        <div className="flex justify-between gap-1">
          {AVATAR_COLOURS.map(({ id }) => {
            const on = id === colour;
            const colourName = t(`auth.colour.${id}` as MessageKey);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                aria-label={colourName}
                onClick={() => setColour(id)}
                className="group flex min-h-11 w-16 flex-col items-center gap-1.5 outline-none"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-12 items-center justify-center rounded-full ring-offset-2 ring-offset-bg group-focus-visible:ring-2 group-focus-visible:ring-ink ${on ? 'ring-2 ring-ink' : ''}`}
                  style={{ backgroundColor: THEME_TOKENS[id].accent, color: THEME_TOKENS[id]['accent-ink'] }}
                >
                  {on && (
                    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                    </svg>
                  )}
                </span>
                <span className={`text-[13px] ${on ? 'font-extrabold' : 'font-semibold'}`}>{colourName}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3 text-muted">
          <Avatar name={name} colour={colour} size={40} />
          <span className="text-[13px]">{t('auth.preview')}</span>
        </div>
      </div>

      {canLock ? (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="create-passcode" className="text-base font-semibold">
              {t('signin.password')}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="create-passcode"
                name="culinerity-lock"
                type={showPasscode ? 'text' : 'password'}
                autoComplete="new-password"
                maxLength={64}
                spellCheck={false}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                aria-describedby="create-passcode-help"
                className={INPUT_CLASS}
              />
              <PillButton
                variant={showPasscode ? 'primary' : 'surface'}
                aria-pressed={showPasscode}
                onClick={() => setShowPasscode((s) => !s)}
              >
                {t('signin.show')}
              </PillButton>
            </div>
            <p id="create-passcode-help" className="px-2 text-[13px] text-pretty text-muted">
              {t('auth.passwordHelp')}
            </p>
          </div>
          <div className="grid gap-2">
            <label htmlFor="create-passcode-again" className="text-base font-semibold">
              {t('auth.confirmPassword')}
            </label>
            <input
              id="create-passcode-again"
              name="culinerity-lock-again"
              type={showPasscode ? 'text' : 'password'}
              autoComplete="new-password"
              maxLength={64}
              spellCheck={false}
              value={again}
              onChange={(e) => setAgain(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      ) : (
        <p className="text-base text-pretty text-muted">
          {t('auth.noPassword')}
        </p>
      )}

      {guestHasData && (
        <div role="radiogroup" aria-labelledby="create-start" className="grid gap-3">
          <p id="create-start" className="text-base font-semibold">
            {t('auth.startWhere')}
          </p>
          <div className="grid gap-2">
            {[
              { value: true, label: t('auth.startCurrent') },
              { value: false, label: t('auth.startFresh') },
            ].map((o) => (
              <PillButton
                key={String(o.value)}
                role="radio"
                aria-checked={useCurrent === o.value}
                tabIndex={useCurrent === o.value ? 0 : -1}
                variant={useCurrent === o.value ? 'primary' : 'surface'}
                onClick={() => setUseCurrent(o.value)}
                onKeyDown={onRadioKey}
              >
                {o.label}
              </PillButton>
            ))}
          </div>
          <p className="px-2 text-[13px] text-pretty text-muted">
            {t('auth.startNote')}
          </p>
        </div>
      )}

      <Live>{message}</Live>

      <div className="grid justify-items-center gap-2">
        {created ? (
          <PillButton onClick={onDone} className="w-full">
            {t('common.done')}
          </PillButton>
        ) : (
          <PillButton type="submit" disabled={busy} className="w-full">
            {busy ? t('auth.creating') : t('auth.createButton')}
          </PillButton>
        )}
        {onCancel && (
          <PillButton variant="text" onClick={onCancel}>
            {t('common.cancel')}
          </PillButton>
        )}
      </div>
    </form>
  );
}
