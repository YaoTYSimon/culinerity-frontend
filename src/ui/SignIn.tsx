import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { AccountRecord, ProfileId, RemoveResult, SignInResult } from '@culinerity/core';
import { useAuth } from '../auth/useAuth';
import { authText, leftoversText } from '../i18n/authText';
import { useT } from '../i18n/I18nProvider';
import { Avatar } from './Avatar';
import { PageHeader } from './PageHeader';
import { CreateProfile } from './CreateProfile';
import { FocusHeading } from './FocusHeading';
import { INPUT_CLASS, Live } from './formParts';
import { PillButton } from './PillButton';

const MAX_SHOWN = 6;

type Mode =
  | { kind: 'choose' }
  | { kind: 'more' }
  | { kind: 'passcode'; id: ProfileId }
  | { kind: 'delete'; id: ProfileId }
  | { kind: 'create' };

interface Props {
  /** Called when the visitor chooses to browse as a guest (the Gate remembers the choice). */
  onGuest?: () => void;
  /** Injected clock (ms) for the pause countdown. */
  now?: () => number;
  /** Calls `cb` about once a second until the returned function is called. Injected in tests. */
  ticker?: (cb: () => void) => () => void;
}

const everySecond = (cb: () => void): (() => void) => {
  const handle = setInterval(cb, 1000);
  return () => clearInterval(handle);
};

/** "Who is this?": the profile chooser, the password step, and the delete / create side screens. */
export function SignIn({ now = Date.now, ticker = everySecond, onGuest }: Props) {
  const { accounts, signIn, remove, continueAsGuest } = useAuth();
  const t = useT();
  const [mode, setMode] = useState<Mode>({ kind: 'choose' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [confirmName, setConfirmName] = useState('');
  // The pause after too many wrong passwords: when it ends, whole seconds left, and whether it has ticked yet.
  const [pause, setPause] = useState<{ until: number; left: number; ticked: boolean } | null>(null);
  const busyRef = useRef(false);
  const passcodeRef = useRef<HTMLInputElement>(null);

  const go = useCallback((next: Mode, note = '') => {
    setMode(next);
    setMessage(note);
    setShowPasscode(false);
    setConfirmName('');
    setPause(null);
  }, []);

  const byId = (id: ProfileId): AccountRecord | undefined => accounts.find((a) => a.id === id);
  const target = mode.kind === 'passcode' || mode.kind === 'delete' ? byId(mode.id) : undefined;
  // The profile vanished (deleted here or in another tab): fall back to the chooser.
  const vanished = (mode.kind === 'passcode' || mode.kind === 'delete') && !target;
  useEffect(() => {
    if (vanished) go({ kind: 'choose' }, t('auth.gone'));
  }, [vanished, go, t]);

  // Count the pause down. Only the seconds shown change; nothing animates.
  const pausing = pause !== null;
  const until = pause?.until ?? 0;
  useEffect(() => {
    if (!pausing) return;
    return ticker(() => {
      const left = Math.ceil((until - now()) / 1000);
      if (left > 0) setPause({ until, left, ticked: true });
      else {
        setPause(null);
        setMessage(t('auth.tryNow'));
      }
    });
  }, [pausing, until, ticker, now, t]);

  function explain(r: Extract<SignInResult, { ok: false }>, account: AccountRecord) {
    switch (r.reason) {
      case 'wrong-passcode': {
        const n = r.triesLeft;
        setMessage(n === undefined ? t('auth.wrongNoCount') : t('auth.wrong', { n }));
        passcodeRef.current?.focus();
        return;
      }
      case 'too-many-attempts': {
        const s = Math.max(1, Math.ceil(r.retryInSeconds ?? 30));
        setPause({ until: now() + s * 1000, left: s, ticked: false });
        setMessage('');
        return;
      }
      case 'unknown-profile':
        go({ kind: 'choose' }, t('auth.gone'));
        return;
      case 'needs-passcode':
        go({ kind: 'passcode', id: account.id });
        return;
      default:
        setMessage(t('auth.noKeep'));
    }
  }

  async function attempt(account: AccountRecord, passcode?: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const r = await signIn(account.id, passcode);
      if (!r.ok) explain(r, account);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function choose(account: AccountRecord) {
    if (busyRef.current) return;
    if (account.verifier) go({ kind: 'passcode', id: account.id });
    else {
      setMessage('');
      void attempt(account);
    }
  }

  function submitPasscode(e: FormEvent) {
    e.preventDefault();
    if (!target || busyRef.current || (pause && pause.left > 0)) return;
    // Read once, then clear at once: the password lives in this local only, never in state or the page.
    const value = passcodeRef.current?.value ?? '';
    if (passcodeRef.current) passcodeRef.current.value = '';
    if (!value) {
      setMessage(t('auth.enterPassword'));
      return;
    }
    setMessage('');
    void attempt(target, value);
  }

  async function submitDelete(e: FormEvent) {
    e.preventDefault();
    if (!target || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    let r: RemoveResult;
    try {
      r = await remove(target.id, confirmName);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
    if (r.ok) return go({ kind: 'choose' });
    if (r.reason === 'name-mismatch') {
      setMessage(t('auth.mismatch'));
    } else if (r.reason === 'unknown-profile') {
      go({ kind: 'choose' }, t('auth.gone'));
    } else {
      go(
        { kind: 'choose' },
        r.remaining.length
          ? t('auth.leftoversShort')
          : t('auth.removeFail'),
      );
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && mode.kind !== 'choose') go({ kind: 'choose' });
  };

  const paused = pause !== null && pause.left > 0;
  const liveText = paused ? t('auth.pause', { n: pause.left }) : message;

  let body;
  if (mode.kind === 'create') {
    body = <CreateProfile onDone={() => go({ kind: 'choose' })} onCancel={() => go({ kind: 'choose' })} />;
  } else if (mode.kind === 'passcode' && target) {
    body = (
      <div className="grid gap-6 pb-4 pt-2">
        <div className="grid justify-items-start gap-4">
          <Avatar name={target.name} colour={target.colour} size={80} />
          <div className="grid gap-2">
            <FocusHeading>{t('signin.hi', { name: target.name })}</FocusHeading>
            <p className="text-base text-pretty text-muted">{t('signin.enter')}</p>
          </div>
        </div>
        <form onSubmit={submitPasscode} className="grid gap-4" noValidate>
          <div className="grid gap-2">
            <label htmlFor="signin-passcode" className="text-base font-semibold">
              {t('signin.password')}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="signin-passcode"
                ref={passcodeRef}
                name="culinerity-lock"
                type={showPasscode ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={64}
                spellCheck={false}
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
          </div>
          <Live mode={pause?.ticked ? 'off' : 'assertive'}>{authText(t, liveText)}</Live>
          {/* Paused: aria-disabled (not disabled) keeps it fully readable; submit() ignores it meanwhile. */}
          <PillButton type="submit" disabled={busy} aria-disabled={paused || undefined} className="w-full">
            {busy ? t('signin.checking') : paused ? t('auth.tryIn', { n: pause.left }) : t('signin.submit')}
          </PillButton>
        </form>
        <div className="grid justify-items-center gap-1">
          <PillButton variant="text" onClick={() => go({ kind: 'choose' })}>
            {t('signin.other')}
          </PillButton>
          <PillButton variant="text" onClick={() => go({ kind: 'delete', id: target.id })}>
            {t('auth.forgot')}
          </PillButton>
        </div>
        <p className="text-[13px] text-pretty text-muted">{t('signin.honesty')}</p>
      </div>
    );
  } else if (mode.kind === 'delete' && target) {
    body = (
      <form onSubmit={submitDelete} className="grid gap-6 pb-4 pt-2" noValidate>
        <div className="grid gap-3">
          <FocusHeading>{t('auth.deleteTitle')}</FocusHeading>
          <p className="text-base text-pretty text-muted">{t('auth.deleteBody', { name: target.name })}</p>
        </div>
        <div className="grid gap-2">
          <label htmlFor="signin-confirm" className="text-base font-semibold">
            {t('auth.typeToConfirm', { name: target.name })}
          </label>
          <input
            id="signin-confirm"
            name="culinerity-confirm-name"
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className={INPUT_CLASS}
          />
        </div>
        <Live>{authText(t, message)}</Live>
        <div className="grid justify-items-center gap-2">
          <PillButton type="submit" disabled={busy} className="w-full">
            {t('auth.deleteProfile')}
          </PillButton>
          <PillButton variant="text" onClick={() => go({ kind: 'passcode', id: target.id })}>
            {t('common.cancel')}
          </PillButton>
        </div>
      </form>
    );
  } else if (mode.kind === 'more') {
    const rest = accounts.slice(MAX_SHOWN);
    body = (
      <div className="grid gap-6 pb-4 pt-2">
        <FocusHeading>{t('auth.more')}</FocusHeading>
        <ul className="grid gap-2">
          {rest.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                aria-label={t('auth.signInAs', { name: a.name })}
                disabled={busy}
                onClick={() => choose(a)}
                className="focus-ring motion-colors flex min-h-11 w-full items-center gap-3 rounded-full bg-surface py-1.5 pe-6 ps-1.5 text-start font-semibold text-ink disabled:opacity-60"
              >
                <Avatar name={a.name} colour={a.colour} size={36} />
                <span className="min-w-0 [overflow-wrap:anywhere]">{a.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <Live>{authText(t, message)}</Live>
        <div className="grid justify-items-center">
          <PillButton variant="text" onClick={() => go({ kind: 'choose' })}>
            {t('common.back')}
          </PillButton>
        </div>
      </div>
    );
  } else {
    const shown = accounts.slice(0, MAX_SHOWN);
    const roomy = accounts.length <= 2;
    body = (
      <div className="grid gap-6 pb-4 pt-2">
        <PageHeader photo="signin-cups" size={112}>
          <FocusHeading>{accounts.length > 1 ? t('signin.who') : t('signin.back')}</FocusHeading>
          <p className="text-base text-pretty text-muted">{t('signin.pick')}</p>
        </PageHeader>
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-5">
          {shown.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                aria-label={t('auth.signInAs', { name: a.name })}
                disabled={busy}
                onClick={() => choose(a)}
                className={`group flex min-h-11 flex-col items-center gap-2 outline-none disabled:opacity-60 ${roomy ? 'w-28' : 'w-[84px]'}`}
              >
                <Avatar
                  name={a.name}
                  colour={a.colour}
                  size={roomy ? 96 : 72}
                  className="group-focus-visible:ring-2 group-focus-visible:ring-ink group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-bg"
                />
                <span className="max-w-full text-center text-base font-semibold leading-tight [overflow-wrap:anywhere]">
                  {a.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <Live>{authText(t, message)}</Live>
        <div className="grid justify-items-center gap-1">
          {accounts.length > MAX_SHOWN && (
            <PillButton variant="surface" onClick={() => go({ kind: 'more' })}>
              {t('signin.more')}
            </PillButton>
          )}
          <PillButton variant="text" onClick={() => go({ kind: 'create' })}>
            {t('start.create')}
          </PillButton>
          <PillButton
            variant="text"
            onClick={() => {
              continueAsGuest();
              onGuest?.();
            }}
          >
            {t('start.guest')}
          </PillButton>
        </div>
        <p className="text-[13px] text-pretty text-muted">{t('signin.honesty')}</p>
      </div>
    );
  }

  return (
    <div onKeyDown={onKeyDown} key={mode.kind === 'passcode' || mode.kind === 'delete' ? mode.kind + mode.id : mode.kind}>
      {body}
    </div>
  );
}
