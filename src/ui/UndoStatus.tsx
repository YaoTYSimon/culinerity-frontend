import { useT } from '../i18n/I18nProvider';
import { PillButton } from './PillButton';

/** What just happened, in a polite live region, with Undo when there is something to put back. */
export function UndoStatus({ text, onUndo }: { text: string | null; onUndo: (() => void) | null }) {
  const t = useT();
  return (
    <div role="status" aria-live="polite" className="empty:hidden">
      {text && (
        <div className="flex flex-wrap items-center gap-x-1">
          <p className="text-base font-semibold">{text}</p>
          {onUndo && <PillButton variant="text" onClick={onUndo}>{t('common.undo')}</PillButton>}
        </div>
      )}
    </div>
  );
}
